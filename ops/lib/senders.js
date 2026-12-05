'use strict';
// Who every Keystone email comes from (applied in the shared "Set sender" step that all KS workflows send through).
//  personal   "Bilal Khan | Keystone <bilal.khan@domain>"     outreach, proposals, audits, nurture, client success
//  accounts   "Keystone Accounts <accounts@domain>"            invoices, quotes, payment reminders
//  operations "Keystone Operations <operations@domain>"        bookings, reports, alerts and other automatic emails (default)
//  team       "The Keystone Team <team@domain>"               cold outreach; replies go to team@reply.<domain> (Resend receiving)
// Reply-To: emails to Bilal himself -> keystoneconsultancy.co@gmail.com (Keystone Settings > reply_to).
// Emails to anyone else -> client_contact_email (bilal.khan@...): clients never see a gmail address (15 Nov rule).
// Until Resend has verified the domain (domain_status = Verified) everything goes from Resend's test sender, which only
// delivers to Bilal's own inbox. A client's own custom From address (set on their My Clients row) is left alone.
// Keystone Settings can override each one: sender_personal, sender_accounts, sender_operations, reply_to.
const TEST_FROM = 'Keystone <onboarding@resend.dev>';
const REPLY_TO = 'keystoneconsultancy.co@gmail.com';
const CLIENT_CONTACT = 'bilal.khan@keystoneconsultancyuk.co.uk';
const INTERNAL = ['khan.bilalbk408@gmail.com', 'keystoneconsultancy.co@gmail.com'];
const KINDS = ['personal', 'accounts', 'operations', 'team'];

function addresses(S = {}) {
  const domain = String(S.sending_domain || '').trim().toLowerCase();
  const verified = !!domain && S.domain_status === 'Verified';
  const local = String(S.sending_address || 'bilal.khan').trim() || 'bilal.khan';
  return {
    domain, verified,
    personal: S.sender_personal || `Bilal Khan | Keystone <${local}@${domain}>`,
    accounts: S.sender_accounts || `Keystone Accounts <accounts@${domain}>`,
    operations: S.sender_operations || `Keystone Operations <operations@${domain}>`,
    team: S.sender_team || `The Keystone Team <team@${domain}>`,
    teamReplyTo: S.cold_reply_to || `team@reply.${domain}`,
    replyTo: S.reply_to || REPLY_TO,
    clientContact: S.client_contact_email || ((domain && verified) ? `${local}@${domain}` : CLIENT_CONTACT),
  };
}

const addrOf = (from) => ((String(from || '').match(/<([^>]+)>/) || [])[1] || String(from || '')).trim().toLowerCase();

// Keystone's own sender (test sender, blank, or anything on our domain) vs a client's own address.
function isKeystoneSender(from, S = {}) {
  const a = addrOf(from);
  const domain = String(S.sending_domain || '').trim().toLowerCase();
  return !a || /@resend\.dev$/.test(a) || (!!domain && (a.endsWith('@' + domain) || a.endsWith('.' + domain)));
}

// Every recipient is Bilal (alert_email / his own inboxes)?
function isInternal(to, S = {}) {
  const mine = new Set(INTERNAL.concat(String(S.alert_email || '').split(',')).map((x) => addrOf(x)).filter(Boolean));
  const list = [].concat(to || []).map(addrOf).filter(Boolean);
  return list.length > 0 && list.every((a) => mine.has(a));
}

// Takes a Resend request ({ body, sender? }) and returns a copy with the right From and Reply-To.
function apply(req, S = {}) {
  const out = JSON.parse(JSON.stringify(req || {}));
  const body = out.body || (out.body = {});
  const kind = KINDS.includes(out.sender) ? out.sender : 'operations';
  const keepReplyTo = !!out.keepReplyTo && !!body.reply_to;
  delete out.sender; delete out.keepReplyTo;
  const A = addresses(S);
  const internal = isInternal(body.to, S);
  if (isKeystoneSender(body.from, S)) {
    // Before the domain is verified Resend only allows its test address, but the display name can still be right.
    body.from = A.verified ? A[kind] : `${(String(A[kind]).match(/^(.*?)\s*</) || [])[1] || 'Keystone'} <onboarding@resend.dev>`;
    if (!keepReplyTo) body.reply_to = internal ? A.replyTo : kind === 'team' ? A.teamReplyTo : A.clientContact;
  } else if (!body.reply_to) {
    body.reply_to = internal ? A.replyTo : A.clientContact;
  }
  return out;
}

module.exports = { TEST_FROM, REPLY_TO, CLIENT_CONTACT, INTERNAL, KINDS, addresses, isKeystoneSender, isInternal, apply };
