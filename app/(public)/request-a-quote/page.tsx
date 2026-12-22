import ContactPage, { generateMetadata } from "../contact/page";

// Same page as /contact, so the contact metadata (canonical /contact) is
// reused verbatim and this URL stays out of app/sitemap.ts.
export { generateMetadata };
export default ContactPage;
