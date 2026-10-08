# Product finder, WhatsApp contact, checkout opt-in, contact list admin

## 1. "Help me choose" product finder (AI)

- A new **Help me choose** page (linked in the top menu and from the shop page) with one text box: "Tell us what you need — budget, what you use it for, new or UK used".
- On submit, the app sends the shopper's description plus a compact list of **live, in-stock** products (name, condition, storage, price in GHS) to the AI.
- The AI returns up to 3 picks, each with a 1–2 sentence reason. Each pick shows the product photo, price and a **View** button that opens its product page, plus **Add to bag** for that exact option.
- The AI can only recommend items that are actually in your catalog. Anything else it returns is dropped.
- If nothing fits (for example, the budget is too low), the AI says so plainly and suggests the closest option or messaging you on WhatsApp.
- If you've run out of AI credits or the AI service is down, shoppers see a clear message instead of a broken page.

## 2. Contact form becomes WhatsApp

- The form keeps Name, Phone, and "What are you looking for?".
- **Send on WhatsApp** opens WhatsApp to +233 53 510 3328 with the message already written, e.g. "Hi M.tech, I'm Ama (0244…). I'm looking for…".
- The email field and the fake "message sent" note are removed.

## 3. Notify-me at checkout

- A tick box on the checkout form: "Keep me posted about new stock and promos". It starts unticked.
- If it's ticked when the customer pays, their name, email and phone are added to your contact list, tagged as coming from checkout.

## 4. Contact list admin page

- A new **Contacts** tab in the admin top bar.
- A table of name, email, phone, where they signed up (account, checkout or website), date, and whether they're still subscribed.
- Search, a filter for subscribed/unsubscribed, a button to turn each person on or off, and delete.
- **Export CSV** to download the list for your email or WhatsApp broadcast tools.
- Counts at the top: total contacts, still subscribed, and new this month.

## Technical details

- The AI request runs on the server and uses the default chat model with streaming. It's built as a server function that loads the live catalog, sends it to the model, and checks the returned items against real product IDs.
- New staff-only server functions for listing, updating and deleting contacts, plus a new admin page in the protected admin section. The navigation gets a fourth link.
- Checkout already sends customer details to the server, so it gets one extra yes/no field and saves the opt-in using the existing contact-list logic. No database changes are needed.

## About connecting to Claude

I'm built on Claude, so you can keep finishing the project here. If you want to work on the code in Claude Code or another tool, connect GitHub from the project settings (GitHub → Connect). Your code then syncs to a GitHub repository in both directions, so you can open it in Claude Code, make changes, and push them back.
