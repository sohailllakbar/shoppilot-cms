import { languagesOf, readLanguage, say as inOurWords, type LanguageSettings, type ShopLanguage } from "@shoppilot/shared";

/** What the ready messages to shoppers say, in Urdu and in Arabic. The owner reads each one in WhatsApp before it is sent. */
export const messageWords = {
  "Hello {name}, this is {store}.": ["السلام علیکم {name}، {store} کی طرف سے پیغام۔", "مرحبًا {name}، معك {store}."],
  "Hello there, this is {store}.": ["السلام علیکم، {store} کی طرف سے پیغام۔", "مرحبًا، معك {store}."],
  "Hello, this is {store}.": ["السلام علیکم، {store} کی طرف سے پیغام۔", "مرحبًا، معك {store}."],

  "Thank you for your order {number}.": ["آپ کے آرڈر {number} کا شکریہ۔", "شكرًا لطلبك {number}."],
  Discount: ["رعایت", "الخصم"],
  "Discount ({code})": ["رعایت ({code})", "الخصم ({code})"],
  "Delivery: {amount}": ["ڈیلیوری: {amount}", "التوصيل: {amount}"],
  "Total: {amount}": ["کل رقم: {amount}", "الإجمالي: {amount}"],
  free: ["مفت", "مجانًا"],
  "paid, thank you": ["ادا ہو چکی، شکریہ", "مدفوع، شكرًا لك"],
  "cash on delivery": ["ڈیلیوری پر نقد ادائیگی", "الدفع نقدًا عند الاستلام"],
  "We send it to: {address}": ["ہم اسے یہاں بھیجیں گے: {address}", "سنرسله إلى: {address}"],
  "Address: {address}": ["پتہ: {address}", "العنوان: {address}"],
  "Please send the money to:": ["براہ کرم رقم یہاں بھیجیں:", "يرجى إرسال المبلغ إلى:"],
  "Please send it to:": ["براہ کرم یہاں بھیجیں:", "يرجى إرساله إلى:"],
  "Write {number} with it. When it is sent, please write the number of the transfer here: {link}": ["ساتھ {number} لکھیں۔ رقم بھیجنے کے بعد براہ کرم ٹرانسفر کا نمبر یہاں لکھیں: {link}", "اكتب معه {number}. وبعد الإرسال، يرجى كتابة رقم التحويل هنا: {link}"],
  "If anything is not right, please tell us here.": ["اگر کچھ درست نہ ہو تو براہ کرم ہمیں یہیں بتائیں۔", "إذا كان هناك أي خطأ، يرجى إخبارنا هنا."],
  "Before we send it, we ask for {amount} in advance.": ["بھیجنے سے پہلے ہم {amount} پیشگی مانگتے ہیں۔", "قبل الإرسال، نطلب {amount} مقدمًا."],
  "The rest, {amount}, you pay when it arrives.": ["باقی {amount} آپ پارسل ملنے پر ادا کریں گے۔", "الباقي، {amount}، تدفعه عند الاستلام."],
  "The rest is {amount}.": ["باقی رقم {amount} ہے۔", "الباقي {amount}."],
  "Please reply here, and we tell you how.": ["براہ کرم یہیں جواب دیں، ہم آپ کو طریقہ بتائیں گے۔", "يرجى الرد هنا وسنخبرك بالطريقة."],
  "Please reply YES to confirm your order.": ["آرڈر کی تصدیق کے لیے براہ کرم جواب میں «جی ہاں» لکھیں۔", "يرجى الرد بكلمة «نعم» لتأكيد طلبك."],
  "Your order {number} is confirmed and we are getting it ready.": ["آپ کے آرڈر {number} کی تصدیق ہو گئی ہے اور ہم اسے تیار کر رہے ہیں۔", "تم تأكيد طلبك {number} ونحن نجهزه الآن."],
  "Your order {number} is on its way.": ["آپ کا آرڈر {number} روانہ ہو گیا ہے۔", "طلبك {number} في الطريق إليك."],
  "Your order {number} is on its way with {courier}.": ["آپ کا آرڈر {number} {courier} کے ذریعے روانہ ہو گیا ہے۔", "طلبك {number} في الطريق إليك مع {courier}."],
  "Tracking number: {number}": ["ٹریکنگ نمبر: {number}", "رقم التتبع: {number}"],
  "Please keep {amount} ready for the rider.": ["براہ کرم رائیڈر کے لیے {amount} تیار رکھیں۔", "يرجى تجهيز {amount} لمندوب التوصيل."],
  "Your order {number} was delivered. We hope you love it. If anything is not right, please tell us here.": ["آپ کا آرڈر {number} پہنچ گیا ہے۔ امید ہے آپ کو پسند آئے گا۔ اگر کچھ درست نہ ہو تو براہ کرم ہمیں یہیں بتائیں۔", "تم توصيل طلبك {number}. نتمنى أن ينال إعجابك. إذا كان هناك أي خطأ، يرجى إخبارنا هنا."],
  "The parcel with your order {number} came back to us. Was something wrong? If you still want it, please reply here, and we send it again.": ["آپ کے آرڈر {number} کا پارسل ہمارے پاس واپس آ گیا ہے۔ کیا کوئی مسئلہ تھا؟ اگر آپ اب بھی اسے چاہتے ہیں تو براہ کرم یہیں جواب دیں، ہم دوبارہ بھیج دیں گے۔", "عادت إلينا شحنة طلبك {number}. هل كانت هناك مشكلة؟ إذا كنت لا تزال ترغب فيه، يرجى الرد هنا وسنرسله مرة أخرى."],
  "Your order {number} was cancelled. If this is a mistake, please reply here.": ["آپ کا آرڈر {number} منسوخ ہو گیا ہے۔ اگر یہ غلطی ہے تو براہ کرم یہیں جواب دیں۔", "تم إلغاء طلبك {number}. إذا كان ذلك خطأ، يرجى الرد هنا."],

  "your order": ["آپ کا آرڈر", "طلبك"],
  "{first} and {second}": ["{first} اور {second}", "{first} و{second}"],
  "{first} and {count} more": ["{first} اور مزید {count}", "{first} و{count} غيره"],
  "We hope you like your {product}. Thank you for your order!": ["امید ہے آپ کو {product} پسند آیا ہو گا۔ آپ کے آرڈر کا شکریہ!", "نتمنى أن ينال {product} إعجابك. شكرًا لطلبك!"],
  "We hope you like {product}. Thank you for your order!": ["امید ہے آپ کو {product} پسند آئے ہوں گے۔ آپ کے آرڈر کا شکریہ!", "نتمنى أن ينال {product} إعجابك. شكرًا لطلبك!"],
  "How is it? A few stars take half a minute, and they help other people to choose: {link}": ["کیسا لگا؟ چند ستارے دینے میں آدھا منٹ لگتا ہے، اور اس سے دوسروں کو انتخاب میں مدد ملتی ہے: {link}", "كيف وجدته؟ التقييم بالنجوم يستغرق نصف دقيقة ويساعد الآخرين على الاختيار: {link}"],
  "Is something not right? Then please write back, and we help you.": ["کچھ ٹھیک نہیں؟ تو براہ کرم جواب میں لکھیں، ہم آپ کی مدد کریں گے۔", "هل هناك مشكلة؟ اكتب لنا وسنساعدك."],
  "This was your {number} order with us. Thank you so much! It means a lot to us.": ["ہمارے ہاں یہ آپ کا آرڈر نمبر {number} تھا۔ آپ کا بہت شکریہ! یہ ہمارے لیے بہت معنی رکھتا ہے۔", "كان هذا طلبك رقم {number} لدينا. شكرًا جزيلًا لك! هذا يعني لنا الكثير."],
  "Thank you for your order. Thank you so much! It means a lot to us.": ["آپ کے آرڈر کا بہت شکریہ! یہ ہمارے لیے بہت معنی رکھتا ہے۔", "شكرًا جزيلًا لطلبك! هذا يعني لنا الكثير."],
  "A small thank-you: with the code {code} you get {off} off your next order. {link}": ["شکریے کے طور پر: کوڈ {code} سے آپ کو اگلے آرڈر پر {off} کی رعایت ملے گی۔ {link}", "هدية شكر صغيرة: مع الرمز {code} تحصل على خصم {off} على طلبك القادم. {link}"],
  "Your {product} should be nearly empty by now.": ["آپ کا {product} اب ختم ہونے والا ہو گا۔", "لا بد أن {product} أوشك على الانتهاء."],
  "You can order again here: {link}": ["آپ یہاں سے دوبارہ آرڈر کر سکتے ہیں: {link}", "يمكنك الطلب مرة أخرى من هنا: {link}"],
  "With the code {code} you get {off} off.": ["کوڈ {code} سے آپ کو {off} کی رعایت ملے گی۔", "مع الرمز {code} تحصل على خصم {off}."],
  "You do not want messages like this? Just tell us.": ["ایسے پیغامات نہیں چاہتے؟ بس ہمیں بتا دیں۔", "لا تريد رسائل كهذه؟ أخبرنا فقط."],

  "You left something in your bag: {product}.": ["آپ کی ٹوکری میں کچھ رہ گیا ہے: {product}۔", "تركت شيئًا في سلتك: {product}."],
  "It is still there for you: {link}": ["یہ اب بھی آپ کے لیے موجود ہے: {link}", "ما زال بانتظارك: {link}"],
  "Do you have a question about it? Just write back.": ["اس کے بارے میں کوئی سوال ہے؟ بس جواب میں لکھ دیں۔", "هل لديك سؤال عنه؟ اكتب لنا فقط."],
  "{product} is back in stock. You can order it here: {link}": ["{product} دوبارہ دستیاب ہے۔ آپ یہاں سے آرڈر کر سکتے ہیں: {link}", "{product} متوفر من جديد. يمكنك طلبه من هنا: {link}"],
  "You wrote to us about “{subject}”.": ["آپ نے ہمیں “{subject}” کے بارے میں لکھا تھا۔", "كتبت إلينا بخصوص “{subject}”."],
  "Here is a gift card for you, with {amount} on it.": ["یہ آپ کے لیے گفٹ کارڈ ہے، اس میں {amount} ہیں۔", "هذه بطاقة هدية لك، وفيها {amount}."],
  "We have given you {amount} as credit.": ["ہم نے آپ کو {amount} کا کریڈٹ دیا ہے۔", "منحناك رصيدًا بقيمة {amount}."],
  "Open it here: {link}": ["اسے یہاں کھولیں: {link}", "افتح من هنا: {link}"],
  "Or type this code at the checkout: {code}": ["یا چیک آؤٹ پر یہ کوڈ لکھیں: {code}", "أو اكتب هذا الرمز عند إتمام الطلب: {code}"],
  "What you do not spend stays on it.": ["جو رقم خرچ نہ ہو، وہ اسی پر باقی رہتی ہے۔", "وما لا تنفقه يبقى محفوظًا."],
  "You can use it until {date}.": ["آپ اسے {date} تک استعمال کر سکتے ہیں۔", "يمكنك استخدامها حتى {date}."],
  "{amount} is paid with a gift card.": ["{amount} گفٹ کارڈ سے ادا ہو چکے ہیں۔", "تم دفع {amount} ببطاقة هدية."],
  "Left to pay: {amount}": ["باقی ادائیگی: {amount}", "المتبقي للدفع: {amount}"],
  "It is about your return {number}.": ["یہ آپ کی واپسی {number} کے بارے میں ہے۔", "الموضوع بخصوص الإرجاع {number}."]
} satisfies Record<string, readonly [ur: string, ar: string]>;

type Values = Record<string, string | number>;
export type Say = (text: keyof typeof messageWords, values?: Values) => string;

export const sayIn = (language: ShopLanguage = "en"): Say => (text, values = {}) =>
  (language === "en" ? inOurWords(text) : messageWords[text][language === "ur" ? 0 : 1]).replace(/\{(\w+)\}/g, (whole, name: string) => (name in values ? String(values[name]) : whole));

/** How to write to a shopper: in the language they used in the shop, or else in the first one. */
export const writingTo = (store: LanguageSettings | null | undefined, used?: string | null): { language: ShopLanguage; /** Stands in front of an address of the shop. */ prefix: string } => {
  const { main, second } = languagesOf(store ?? undefined);
  return second && readLanguage(used) === second ? { language: second, prefix: `/${second}` } : { language: main, prefix: "" };
};

/** "Hello Sana, this is Noor." */
export const helloTo = (customerName: string, storeName: string, say: Say) => {
  const [name] = customerName.trim().split(/\s+/);
  return name ? say("Hello {name}, this is {store}.", { name, store: storeName }) : say("Hello there, this is {store}.", { store: storeName });
};
