// file: src/app/module/business/contact-us/type.ts

/** the fields of the contact form */
/* OLDCODE
export type BMContactUsFormKeyType = 'name' | 'email' | 'phone' | 'comment';
OLDCODE */
/* NEWCODE */
export type BMContactUsFormKeyType = 'fname' | 'lname' | 'email' | 'phone' | 'comment';
/* NEWCODE */

export type BMContactUsFormModelType = Record<BMContactUsFormKeyType, string>;
