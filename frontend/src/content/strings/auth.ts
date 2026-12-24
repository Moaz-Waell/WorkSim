/** UI strings of the "auth" area. Only the task that builds this area adds keys. */
export const auth = {
  "auth.needsJavaScript":
    "WorkSim needs JavaScript. Turn it on in your browser, then reload this page.",
  "auth.panelLabel": "About WorkSim",
  "auth.panel.tickets":
    "Work real tickets on a sprint board, with an editor and test runs in your browser.",
  "auth.panel.squad":
    "Seven AI teammates plan, review and test with you, always labelled as AI.",
  "auth.panel.record":
    "Leave with a portfolio of system-recorded work that recruiters can check.",

  "auth.field.email": "Email",
  "auth.field.password": "Password",
  "auth.field.newPassword": "New password",
  "auth.field.confirm": "Confirm password",
  "auth.field.fullName": "Full name",
  "auth.showPassword": "Show password",
  "auth.rule.length": "8+ characters",
  "auth.rule.uppercase": "1 uppercase letter",
  "auth.rule.digit": "1 digit",
  "auth.rule.special": "1 special character",
  "auth.rule.met": "Met:",
  "auth.rule.unmet": "Not met yet:",

  "auth.error.fullName": "Your name is missing. Enter your full name.",
  "auth.error.emailEmpty": "Your email is missing. Enter your email address.",
  "auth.error.passwordEmpty": "Your password is missing. Enter your password.",
  "auth.error.passwordWeak":
    "This password is too weak. Meet every point of the list.",
  "auth.error.confirmEmpty":
    "The second password is missing. Enter the same password again.",
  "auth.error.confirm":
    "The two passwords are different. Enter the same password again.",
  "auth.error.consent":
    "Your agreement is missing. Tick the box to create an account.",
  "auth.error.linkPassword":
    "This password is incorrect. Check it and try again.",

  "auth.signIn.title": "Sign in to WorkSim",
  "auth.signIn.forgot": "Forgot password?",
  "auth.signIn.register": "Create an account",
  "auth.signIn.newHere": "New to WorkSim?",
  "auth.or": "or",
  "auth.google": "Continue with Google",
  "auth.linkedin": "Continue with LinkedIn",
  "auth.locked": "Too many failed attempts. Try again in {time}.",
  "auth.lockedMinutes":
    "Too many failed attempts. Minutes until you can try again: {minutes}.",
  "auth.rateLimited":
    "Too many sign-in attempts from this network. Wait {seconds} seconds.",

  "auth.key.federated_expired":
    "This sign-in attempt expired. Please try again.",
  "auth.key.provider_unavailable":
    "The sign-in provider is not responding. Try again later, or sign in with your email and password.",
  "auth.key.email_unverified":
    "The provider has not verified your email address. Create an account with your email instead.",
  "auth.key.account_suspended":
    "This account is suspended. Contact the platform administrator if you think this is a mistake.",
  "auth.key.account_locked":
    "This account is locked after too many failed attempts. Try again in a few minutes.",
  "auth.key.provider_already_linked":
    "Your WorkSim account is linked to a different account at this provider. Sign in with that one, or use your password.",

  "auth.register.title": "Create your account",
  "auth.register.submit": "Create account",
  "auth.register.haveAccount": "Already have an account?",
  "auth.register.consent":
    "I agree to the processing of my data for this simulation (PDPL 151/2020)",
  "auth.register.dataLink": "What WorkSim stores",

  "auth.data.title": "What WorkSim stores",
  "auth.data.intro":
    "WorkSim keeps the data that the simulation needs to run and to build your record:",
  "auth.data.account":
    "Your name, your email address and your profile settings.",
  "auth.data.password":
    "Your password only as a hash, from which it cannot be read back.",
  "auth.data.work":
    "Your work in the simulation: tickets, code, test runs, pull requests, reviews and quiz answers.",
  "auth.data.messages": "Your messages to the AI teammates, and their replies.",

  "auth.verify.title": "Check your inbox",
  "auth.verify.sentTo": "We sent a verification link to",
  "auth.verify.expires": "It expires in 24 hours.",
  "auth.verify.continue": "Continue to dashboard",
  "auth.verify.countdown": "Resend link in {time}",
  "auth.verify.waitReason": "You can ask for a new link once every 60 seconds.",
  "auth.verify.sentAgain": "We sent a new link. Check your inbox.",
  "auth.verify.checking": "Checking your link…",
  "auth.verify.done":
    "Your email is verified. You can enroll in simulations now.",
  "auth.verify.goToCatalog": "Go to catalog",
  "auth.verify.already":
    "The email of this account is already verified. There is nothing left to do.",
  "auth.badLink":
    "This link has expired or was already used. Request a new one.",
  "auth.badLink.signIn": "Sign in first, then we can send you a new link.",

  "auth.forgot.title": "Reset your password",
  "auth.forgot.intro":
    "Enter the email of your account. We send you a link to choose a new password.",
  "auth.forgot.submit": "Send reset link",
  "auth.forgot.sent":
    "If an account exists for this email, we've sent a reset link. It expires in 15 minutes.",
  "auth.backToSignIn": "Back to sign in",

  "auth.reset.title": "Choose a new password",
  "auth.reset.submit": "Update password",
  "auth.reset.done": "Password updated. All other sessions were signed out.",
  "auth.reset.requestNew": "Request a new link",

  "auth.link.title": "Link your Google account",
  "auth.link.exists": "An account with",
  "auth.link.explain":
    "already exists. Enter its password to link Google sign-in.",
  "auth.link.submit": "Link accounts",

  "stamp.verified": "Email verified",
} as const satisfies Record<string, string>;
