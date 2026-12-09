/** FAQ entries from the app's FAQScreen (FAQ_ITEMS), the current approved answers. */
export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    "q": "How does delivery work?",
    "a": "We offer standard and same-day delivery on eligible products and locations. Delivery options and estimated dates are shown at checkout."
  },
  {
    "q": "Can I get same-day delivery?",
    "a": "Same-day delivery is available for selected products and pincodes. If it’s available for your order, you’ll see the option at checkout."
  },
  {
    "q": "How can I track my order?",
    "a": "Go to Orders and select your order to see its current status, estimated delivery time, and tracking updates."
  },
  {
    "q": "Can I cancel or change my order?",
    "a": "You can cancel an order before it is shipped. Once it has been shipped, cancellation or changes may not be possible."
  },
  {
    "q": "Can I return or exchange a book?",
    "a": "Returns or exchanges are available for eligible products. Check the product’s return policy or contact us if your order arrives damaged or incorrect."
  },
  {
    "q": "When will I receive my refund?",
    "a": "Once your refund is approved, it is processed to your original payment method. The time it takes to reflect can vary depending on your payment provider."
  },
  {
    "q": "What do the used-book grades mean?",
    "a": "Used books are graded based on their physical condition. The grade and condition details are shown on the product page before you place your order."
  },
  {
    "q": "How does Print work?",
    "a": "Upload your files, choose your printing preferences, add your delivery details, and place your order. We’ll print and deliver your documents to you."
  },
  {
    "q": "What payment methods can I use?",
    "a": "You can pay using the payment methods available at checkout, including UPI, cards, and other supported options."
  },
  {
    "q": "Can I order without creating an account?",
    "a": "You may browse products without an account. Some features, such as placing orders or tracking purchases, may require you to sign in."
  },
  {
    "q": "How do I use a coupon or offer?",
    "a": "Enter your coupon code at checkout and select Apply. If the coupon is valid for your order, the discount will be reflected in your bill."
  },
  {
    "q": "What if my book arrives damaged or incorrect?",
    "a": "Contact us as soon as possible with your order details and photos of the issue. Our support team will help you with the next steps."
  },
  {
    "q": "How do I check if delivery is available in my area?",
    "a": "Enter your pincode on the product or checkout page to see whether the product can be delivered to your location and the available delivery options."
  },
  {
    "q": "How do I buy a Kitabwalah gift card?",
    "a": "Choose a gift card amount, enter the recipient’s details and message, then complete the payment. The gift card is sent to the recipient with the code and instructions to redeem it."
  }
];
