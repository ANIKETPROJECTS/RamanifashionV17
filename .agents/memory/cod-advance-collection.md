---
name: COD advance collection
description: The store's payment split for cash-on-delivery orders.
---

For this store, customers pay the configured COD advance online through PhonePe at checkout. After PhonePe confirms it, the order is confirmed; the courier collects only the remaining product subtotal.

**Why:** This is the client's required COD collection flow, and the split is not recoverable from the code alone.

**How to apply:** Show the online advance, amount paid, and COD balance separately. Do not pass the advance to the courier as COD. For GA4, report product subtotal as purchase value and the online COD confirmation charge separately as shipping. Never send customer contact or address details to analytics.
