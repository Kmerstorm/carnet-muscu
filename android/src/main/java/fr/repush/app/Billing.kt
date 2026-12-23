package fr.repush.app

import com.android.billingclient.api.*
import org.json.JSONArray
import org.json.JSONObject

/** Google Play Billing. L'appli ne décide jamais d'un droit : chaque achat est transmis au serveur, qui le vérifie auprès de Google. */
class Billing(private val a: Screen) : PurchasesUpdatedListener {
    private val details = mutableMapOf<String, ProductDetails>()
    private var owned = listOf<Purchase>()
    private val client = BillingClient.newBuilder(a).setListener(this)
        .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
        .enableAutoServiceReconnection().build()

    private fun emit(state: String, o: JSONObject = JSONObject()) = Screen.tell("billing", o.put("state", state).toString())

    private fun ready(next: () -> Unit) {
        if (client.isReady) return next()
        client.startConnection(object : BillingClientStateListener {
            override fun onBillingSetupFinished(r: BillingResult) { if (r.responseCode == BillingClient.BillingResponseCode.OK) next() else emit("unavailable", JSONObject().put("code", r.responseCode)) }
            override fun onBillingServiceDisconnected() {}
        })
    }

    fun products() = ready {
        val list = PRODUCTS.map { QueryProductDetailsParams.Product.newBuilder().setProductId(it).setProductType(BillingClient.ProductType.SUBS).build() }
        client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(list).build()) { r, found ->
            if (r.responseCode != BillingClient.BillingResponseCode.OK) { emit("unavailable", JSONObject().put("code", r.responseCode)); return@queryProductDetailsAsync }
            details.clear()
            val out = JSONArray()
            for (p in found.productDetailsList) {
                details[p.productId] = p
                for (o in p.subscriptionOfferDetails.orEmpty()) if (o.offerId == null) out.put(JSONObject().put("product", p.productId).put("plan", o.basePlanId)
                    .put("price", o.pricingPhases.pricingPhaseList.last().formattedPrice).put("period", o.pricingPhases.pricingPhaseList.last().billingPeriod))
            }
            emit("products", JSONObject().put("list", out))
        }
    }

    fun buy(product: String, plan: String, account: String) = ready {
        val p = details[product]
        val offer = p?.subscriptionOfferDetails?.firstOrNull { it.basePlanId == plan && it.offerId == null }
        if (p == null || offer == null) { emit("missing"); return@ready }
        val b = BillingFlowParams.newBuilder()
            .setProductDetailsParamsList(listOf(BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(p).setOfferToken(offer.offerToken).build()))
            .setObfuscatedAccountId(account)
        val old = owned.firstOrNull { it.purchaseState == Purchase.PurchaseState.PURCHASED }
        if (old != null) b.setSubscriptionUpdateParams(BillingFlowParams.SubscriptionUpdateParams.newBuilder().setOldPurchaseToken(old.purchaseToken)
            .setSubscriptionReplacementMode(BillingFlowParams.SubscriptionUpdateParams.ReplacementMode.WITH_TIME_PRORATION).build())
        a.runOnUiThread { client.launchBillingFlow(a, b.build()) }
    }

    fun restore(asked: Boolean) = ready {
        client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.SUBS).build()) { r, list ->
            if (r.responseCode == BillingClient.BillingResponseCode.OK) { owned = list; send(list, asked) } else if (asked) emit("unavailable", JSONObject().put("code", r.responseCode))
        }
    }

    private fun send(list: List<Purchase>, asked: Boolean) = emit("purchases", JSONObject().put("asked", asked).put("list", JSONArray(list.map {
        JSONObject().put("token", it.purchaseToken).put("product", it.products.firstOrNull() ?: "").put("pending", it.purchaseState == Purchase.PurchaseState.PENDING)
    })))

    override fun onPurchasesUpdated(r: BillingResult, list: MutableList<Purchase>?) {
        when (r.responseCode) {
            BillingClient.BillingResponseCode.OK -> restore(true)
            BillingClient.BillingResponseCode.USER_CANCELED -> emit("cancelled")
            BillingClient.BillingResponseCode.ITEM_ALREADY_OWNED -> restore(true)
            else -> emit("failed", JSONObject().put("code", r.responseCode))
        }
    }

    fun close() = client.endConnection()

    companion object { val PRODUCTS = listOf("premium", "coach", "coachpro") }
}
