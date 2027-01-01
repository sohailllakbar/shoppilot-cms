import { inAmerican } from "./habits.js";
import type { ShopLanguage } from "./shop-language.js";
import { standardWords } from "./standard-words.js";

/** What only the emails to shoppers say. Everything else, such as "Delivery" or "Size", is in the lists of the store. */
const emailWords = {
  "Sent by {store}.": ["{store} کی طرف سے۔", "مرسلة من {store}."],
  "Questions? Reply to this email or write to {email}.": ["کوئی سوال؟ اس ای میل کا جواب دیں یا {email} پر لکھیں۔", "هل لديك سؤال؟ ردّ على هذه الرسالة أو اكتب إلى {email}."],
  "On the card:": ["کارڈ پر:", "على البطاقة:"],
  "It is a gift, and we wrap it.": ["یہ تحفہ ہے، اور ہم اسے پیک کریں گے۔", "إنه هدية، وسنقوم بتغليفه."],
  "It is a gift.": ["یہ تحفہ ہے۔", "إنه هدية."],
  "{name} (free gift)": ["{name} (مفت تحفہ)", "{name} (هدية مجانية)"],
  Discount: ["رعایت", "الخصم"],
  "Discount ({code})": ["رعایت ({code})", "الخصم ({code})"],
  "Includes {tax}": ["{tax} شامل ہے", "يشمل {tax}"],
  Payment: ["ادائیگی", "الدفع"],
  "Deliver to": ["ڈیلیوری کا پتہ", "التوصيل إلى"],
  "Note for the courier": ["کوریئر کے لیے ہدایت", "ملاحظة لشركة التوصيل"],
  "Track your order": ["اپنا آرڈر دیکھیں", "تتبع طلبك"],
  "View your orders": ["اپنے آرڈرز دیکھیں", "عرض طلباتك"],

  "Reset your {store} password": ["{store} کا پاس ورڈ دوبارہ بنائیں", "إعادة تعيين كلمة المرور في {store}"],
  "Reset your password": ["پاس ورڈ دوبارہ بنائیں", "إعادة تعيين كلمة المرور"],
  "Someone asked to reset the password for your {store} account.": ["کسی نے {store} پر آپ کے اکاؤنٹ کا پاس ورڈ دوبارہ بنانے کی درخواست کی ہے۔", "طلب أحدهم إعادة تعيين كلمة المرور لحسابك في {store}."],
  "Choose a new password": ["نیا پاس ورڈ منتخب کریں", "اختر كلمة مرور جديدة"],
  "This link works once and expires in {minutes} minutes. If you did not ask for it, you can ignore this email.": ["یہ لنک صرف ایک بار کام کرتا ہے اور {minutes} منٹ بعد ختم ہو جاتا ہے۔ اگر آپ نے درخواست نہیں کی تو اس ای میل کو نظر انداز کر دیں۔", "يعمل هذا الرابط مرة واحدة وتنتهي صلاحيته بعد {minutes} دقيقة. إذا لم تطلب ذلك، يمكنك تجاهل هذه الرسالة."],

  "Your {store} order {number}": ["{store} پر آپ کا آرڈر {number}", "طلبك {number} من {store}"],
  "Thank you for your order": ["آپ کے آرڈر کا شکریہ", "شكرًا لطلبك"],
  "We have received your order {number}.": ["ہمیں آپ کا آرڈر {number} مل گیا ہے۔", "لقد استلمنا طلبك {number}."],
  "Please send {amount} to:": ["براہ کرم {amount} یہاں بھیجیں:", "يرجى إرسال {amount} إلى:"],
  "Write {number} as the payment note, so we know it is yours. When you have sent it, open your order with the button below and write the number of the transfer there. Then we can look for it at once.": ["ادائیگی کے نوٹ میں {number} لکھیں تاکہ ہمیں معلوم ہو کہ یہ آپ کی ہے۔ رقم بھیجنے کے بعد نیچے والے بٹن سے اپنا آرڈر کھولیں اور وہاں ٹرانسفر کا نمبر لکھیں۔ پھر ہم اسے فوراً دیکھ سکیں گے۔", "اكتب {number} في ملاحظة الدفع حتى نعرف أنها منك. بعد الإرسال، افتح طلبك من الزر أدناه واكتب رقم التحويل هناك، وعندها نتحقق منه فورًا."],

  "Your {store} order {number} is confirmed": ["{store} پر آپ کے آرڈر {number} کی تصدیق ہو گئی ہے", "تم تأكيد طلبك {number} من {store}"],
  "Your order is confirmed": ["آپ کے آرڈر کی تصدیق ہو گئی ہے", "تم تأكيد طلبك"],
  "Good news: we have confirmed your order and will prepare it for delivery.": ["خوشخبری: ہم نے آپ کے آرڈر کی تصدیق کر دی ہے اور اسے ڈیلیوری کے لیے تیار کر رہے ہیں۔", "خبر سار: لقد أكدنا طلبك وسنجهزه للتوصيل."],
  "Your {store} order {number} is on its way": ["{store} سے آپ کا آرڈر {number} روانہ ہو گیا ہے", "طلبك {number} من {store} في الطريق إليك"],
  "Your order is on its way": ["آپ کا آرڈر روانہ ہو گیا ہے", "طلبك في الطريق إليك"],
  "Your order has been handed over for delivery.": ["آپ کا آرڈر ڈیلیوری کے لیے دے دیا گیا ہے۔", "تم تسليم طلبك إلى شركة التوصيل."],
  "Your {store} order {number} was delivered": ["{store} سے آپ کا آرڈر {number} پہنچ گیا ہے", "تم توصيل طلبك {number} من {store}"],
  "Your order was delivered": ["آپ کا آرڈر پہنچ گیا ہے", "تم توصيل طلبك"],
  "Your order is marked as delivered. We hope you love it.": ["آپ کا آرڈر پہنچا دیا گیا ہے۔ امید ہے آپ کو پسند آئے گا۔", "تم تسجيل طلبك على أنه وصل. نتمنى أن ينال إعجابك."],
  "Your {store} order {number} was cancelled": ["{store} پر آپ کا آرڈر {number} منسوخ ہو گیا ہے", "تم إلغاء طلبك {number} من {store}"],
  "Your order was cancelled": ["آپ کا آرڈر منسوخ ہو گیا ہے", "تم إلغاء طلبك"],
  "Your order has been cancelled and will not be delivered. If you did not expect this, or you have already paid, please contact us.": ["آپ کا آرڈر منسوخ کر دیا گیا ہے اور ڈیلیور نہیں ہو گا۔ اگر آپ کو اس کی توقع نہیں تھی یا آپ ادائیگی کر چکے ہیں تو براہ کرم ہم سے رابطہ کریں۔", "تم إلغاء طلبك ولن يتم توصيله. إذا لم تكن تتوقع ذلك أو كنت قد دفعت بالفعل، يرجى التواصل معنا."],
  "Your {store} order {number} came back to us": ["{store} سے آپ کا آرڈر {number} ہمارے پاس واپس آ گیا ہے", "عاد إلينا طلبك {number} من {store}"],
  "Your parcel came back to us": ["آپ کا پارسل ہمارے پاس واپس آ گیا ہے", "عادت إلينا شحنتك"],
  "We could not hand over your order, and the parcel came back to us. If you still want it, or if something was wrong, please write to us.": ["ہم آپ کا آرڈر آپ تک نہیں پہنچا سکے اور پارسل ہمارے پاس واپس آ گیا ہے۔ اگر آپ اب بھی اسے چاہتے ہیں یا کوئی مسئلہ تھا تو براہ کرم ہمیں لکھیں۔", "لم نتمكن من تسليم طلبك وعادت الشحنة إلينا. إذا كنت لا تزال ترغب فيه، أو كانت هناك مشكلة، يرجى الكتابة إلينا."],
  "Please keep {amount} ready for cash on delivery.": ["براہ کرم ڈیلیوری پر ادائیگی کے لیے {amount} تیار رکھیں۔", "يرجى تجهيز {amount} للدفع عند الاستلام."],
  "Courier: {courier}": ["کوریئر: {courier}", "شركة التوصيل: {courier}"],
  "Tracking number: {number}": ["ٹریکنگ نمبر: {number}", "رقم التتبع: {number}"],
  "Follow the parcel": ["پارسل کو ٹریک کریں", "تتبع الشحنة"],
  "Order {number}": ["آرڈر {number}", "الطلب {number}"],

  "{title}: {store} order {number}": ["{title}: {store} آرڈر {number}", "{title}: طلب {number} من {store}"],
  "Your money is here": ["آپ کی رقم مل گئی ہے", "وصل المبلغ"],
  "Thank you! We have received {amount} for your order {number}.": ["شکریہ! ہمیں آپ کے آرڈر {number} کے لیے {amount} مل گئے ہیں۔", "شكرًا لك! استلمنا {amount} مقابل طلبك {number}."],
  "{amount} is left to pay when your parcel arrives.": ["باقی {amount} پارسل ملنے پر ادا کرنے ہیں۔", "يتبقى {amount} تدفعه عند وصول شحنتك."],
  "{amount} is left to pay.": ["باقی {amount} ادا کرنے ہیں۔", "يتبقى {amount} للدفع."],
  "We could not find your money yet": ["آپ کی رقم ابھی ہمیں نہیں ملی", "لم نجد المبلغ بعد"],
  "You wrote that you sent {amount} for your order {number}. We looked, and it has not arrived in our account. Please check the number in your bank or wallet, and send it to us once more on the page of your order.": ["آپ نے لکھا کہ آپ نے آرڈر {number} کے لیے {amount} بھیجے ہیں۔ ہم نے دیکھا، لیکن رقم ہمارے اکاؤنٹ میں نہیں آئی۔ براہ کرم اپنے بینک یا والٹ میں نمبر دیکھیں اور اپنے آرڈر کے صفحے پر ہمیں دوبارہ بھیجیں۔", "كتبت أنك أرسلت {amount} مقابل طلبك {number}. بحثنا ولم يصل المبلغ إلى حسابنا. يرجى التحقق من الرقم في البنك أو المحفظة وإرساله إلينا مرة أخرى من صفحة طلبك."],
  "You wrote that you sent {amount} (number {reference}) for your order {number}. We looked, and it has not arrived in our account. Please check the number in your bank or wallet, and send it to us once more on the page of your order.": ["آپ نے لکھا کہ آپ نے آرڈر {number} کے لیے {amount} بھیجے ہیں (نمبر {reference})۔ ہم نے دیکھا، لیکن رقم ہمارے اکاؤنٹ میں نہیں آئی۔ براہ کرم اپنے بینک یا والٹ میں نمبر دیکھیں اور اپنے آرڈر کے صفحے پر ہمیں دوبارہ بھیجیں۔", "كتبت أنك أرسلت {amount} (الرقم {reference}) مقابل طلبك {number}. بحثنا ولم يصل المبلغ إلى حسابنا. يرجى التحقق من الرقم في البنك أو المحفظة وإرساله إلينا مرة أخرى من صفحة طلبك."],

  "Your {store} return {number} is accepted": ["{store} نے آپ کی واپسی {number} قبول کر لی ہے", "تم قبول طلب الإرجاع {number} من {store}"],
  "Your {store} exchange {number} is accepted": ["{store} نے آپ کی تبدیلی {number} قبول کر لی ہے", "تم قبول طلب الاستبدال {number} من {store}"],
  "Your {store} return {number} could not be accepted": ["{store} آپ کی واپسی {number} قبول نہیں کر سکا", "تعذر قبول طلب الإرجاع {number} من {store}"],
  "Your {store} exchange {number} could not be accepted": ["{store} آپ کی تبدیلی {number} قبول نہیں کر سکا", "تعذر قبول طلب الاستبدال {number} من {store}"],
  "Your {store} return {number} is refunded": ["{store} نے آپ کی واپسی {number} کی رقم بھیج دی ہے", "تم رد مبلغ الإرجاع {number} من {store}"],
  "Your {store} exchange {number} is refunded": ["{store} نے آپ کی تبدیلی {number} کی رقم بھیج دی ہے", "تم رد مبلغ الاستبدال {number} من {store}"],
  "Your request is accepted": ["آپ کی درخواست قبول ہو گئی ہے", "تم قبول طلبك"],
  "We have accepted your request. We will contact you about how to send the item back. Please keep it until then.": ["ہم نے آپ کی درخواست قبول کر لی ہے۔ چیز واپس بھیجنے کا طریقہ بتانے کے لیے ہم آپ سے رابطہ کریں گے۔ تب تک براہ کرم اسے اپنے پاس رکھیں۔", "لقد قبلنا طلبك. سنتواصل معك بشأن طريقة إعادة المنتج، ويرجى الاحتفاظ به حتى ذلك الحين."],
  "We could not accept your request": ["ہم آپ کی درخواست قبول نہیں کر سکے", "لم نتمكن من قبول طلبك"],
  "We have looked at your request and could not accept it.": ["ہم نے آپ کی درخواست دیکھی، لیکن اسے قبول نہیں کر سکے۔", "راجعنا طلبك ولم نتمكن من قبوله."],
  "Your money is on its way": ["آپ کی رقم بھیج دی گئی ہے", "المبلغ في الطريق إليك"],
  "We have sent your refund. It can take a few days to arrive.": ["ہم نے آپ کی رقم واپس بھیج دی ہے۔ پہنچنے میں چند دن لگ سکتے ہیں۔", "لقد أرسلنا المبلغ المسترد. قد يستغرق وصوله بضعة أيام."],
  "Your credit is ready": ["آپ کا کریڈٹ تیار ہے", "رصيدك جاهز"],
  "We have given you {amount} as credit. Type the code at the checkout. What you do not spend stays on it.": ["ہم نے آپ کو {amount} کا کریڈٹ دیا ہے۔ چیک آؤٹ پر کوڈ لکھیں۔ جو رقم خرچ نہ ہو، وہ اسی پر باقی رہتی ہے۔", "منحناك رصيدًا بقيمة {amount}. اكتب الرمز عند إتمام الطلب. وما لا تنفقه يبقى محفوظًا فيه."],
  "A gift card from {store}": ["{store} کا گفٹ کارڈ", "بطاقة هدية من {store}"],
  "Your credit at {store}": ["{store} پر آپ کا کریڈٹ", "رصيدك في {store}"],
  "A gift card for you": ["آپ کے لیے گفٹ کارڈ", "بطاقة هدية لك"],
  "You have {amount} to spend at {store}.": ["{store} پر خرچ کرنے کے لیے آپ کے پاس {amount} ہیں۔", "لديك {amount} لتنفقها في {store}."],
  "Type the code at the checkout. What you do not spend stays on it.": ["چیک آؤٹ پر کوڈ لکھیں۔ جو رقم خرچ نہ ہو، وہ اسی پر باقی رہتی ہے۔", "اكتب الرمز عند إتمام الطلب. وما لا تنفقه يبقى محفوظًا فيه."],
  "You can use it until {date}.": ["آپ اسے {date} تک استعمال کر سکتے ہیں۔", "يمكنك استخدامها حتى {date}."],
  "Open your gift card": ["اپنا گفٹ کارڈ کھولیں", "افتح بطاقة الهدية"],
  "Gift card …{end}": ["گفٹ کارڈ …{end}", "بطاقة هدية …{end}"],
  "Gift card": ["گفٹ کارڈ", "بطاقة هدية"],
  "Left to pay": ["باقی ادائیگی", "المتبقي للدفع"],
  "Paid by card": ["کارڈ سے ادا ہو گیا", "مدفوع بالبطاقة"],
  Reason: ["وجہ", "السبب"],
  "Refund: {amount}": ["واپس کی گئی رقم: {amount}", "المبلغ المسترد: {amount}"],
  "Request {number}": ["درخواست {number}", "الطلب {number}"]
} satisfies Record<string, readonly [ur: string, ar: string]>;

export type EmailSentence = keyof typeof emailWords;
const sentences = new Map<string, readonly [string, string]>(Object.entries(emailWords));
type Values = Record<string, string | number>;

/** Keeps a name or an amount together inside a sentence that is read from the other side. */
const apart = (value: string) => `\u2068${value}\u2069`;
const escapeHtml = (value: string) => value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Who writes the email: the language of the shopper, the owner's own texts in it, and whether its English is American. */
export const speaker = (language: ShopLanguage = "en", ownWords: (text: string) => string = (text) => text, isAmerican = false) => {
  const isRtl = language !== "en";
  const column = language === "ar" ? 1 : 0;
  // Owners also write "black" where the list has "Black".
  const find = (text: string) => {
    const known = sentences.get(text) ?? standardWords.get(text) ?? standardWords.get(text.charAt(0).toUpperCase() + text.slice(1));
    return isRtl ? (known?.[column] ?? text) : isAmerican && known ? inAmerican(text) : text;
  };
  const fill = (text: string, values: Values, wrap: (value: string) => string) => text.replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? wrap(String(values[name])) : whole));
  const inside = isRtl ? apart : (value: string) => value;
  return {
    language,
    isRtl,
    say: (text: EmailSentence, values: Values = {}) => fill(find(text), values, inside),
    /** For the subject, which some mailboxes show without knowing the invisible marks. */
    subject: (text: EmailSentence, values: Values) => fill(find(text), values, (value) => value),
    /** For HTML. The values are HTML already. */
    html: (text: EmailSentence, values: Values = {}) => fill(escapeHtml(find(text)), values, inside),
    /** A name that the owner gave, or a word that every shop has, such as "Size". */
    name: (text: string) => {
      const own = ownWords(text);
      return own === text ? find(text) : own;
    }
  };
};
export type Speaker = ReturnType<typeof speaker>;
