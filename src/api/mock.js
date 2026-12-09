/**
 * In-memory stand-in for the lawyer API, so the panel is runnable and
 * demo-able before routes/lawyers.js is deployed.
 *
 *   VITE_MOCK=true npm run dev
 *
 * Sign in with any email + password. Live windows count down for real.
 */

const now = () => new Date();
const mins = (n) => new Date(Date.now() + n * 60 * 1000).toISOString();
const ago = (h) => new Date(Date.now() - h * 3600 * 1000).toISOString();

const LAWYER = {
  _id: "lw_1",
  name: "Adv. Harpreet Singh",
  email: "harpreet@example.com",
  phone: "98xxxxxx10",
  city: "Amritsar",
  state: "Punjab",
  address: "Court Road, Amritsar",
  barEnrollmentNumber: "P/1234/2015",
  barCouncilState: "Punjab & Haryana",
  yearsExperience: 9,
  specializations: ["registry", "sale-deed", "mutation", "property-verification"],
  status: "verified",
  isAvailable: true,
  maxActiveCases: 5,
  activeCaseCount: 2,
  bank: { accountName: "Harpreet Singh", ifsc: "HDFC0001234", bankName: "HDFC Bank", upiId: "" },
};

const SERVICES = [
  { slug: "registry", name: "Registry" },
  { slug: "sale-deed", name: "Sale Deed" },
  { slug: "agreement-to-sell", name: "Agreement to Sell" },
  { slug: "noc", name: "NOC" },
  { slug: "mutation", name: "Mutation" },
  { slug: "revenue-record-copy", name: "Revenue Record Copy" },
  { slug: "property-verification", name: "Property Verification" },
  { slug: "power-of-attorney", name: "Power of Attorney" },
  { slug: "legal-notice", name: "Legal Notice" },
  { slug: "other", name: "Other" },
];

let CASES = [
  {
    _id: "c1",
    caseId: "LNL-2607-0143",
    serviceSlug: "registry",
    service: { name: "Registry", slug: "registry" },
    city: "Amritsar",
    state: "Punjab",
    status: "waiting_for_lawyer",
    description:
      "Need help registering a 250 sq yd residential plot in Ranjit Avenue. Seller has the original allotment letter; buyer is my client.",
    details: { plotArea: "2250", considerationValue: "4200000" },
    documents: [
      { _id: "d1", name: "allotment-letter.pdf", mime: "application/pdf", size: 482113, uploadedBy: "customer", isDeliverable: false },
      { _id: "d2", name: "buyer-aadhaar.jpg", mime: "image/jpeg", size: 221004, uploadedBy: "customer", isDeliverable: false },
    ],
    assignment: { round: 1, tier: "same_city", windowExpiresAt: mins(11.4) },
    payment: { amount: 5000, lawyerPayout: 4000, status: "held" },
    createdAt: ago(0.1),
  },
  {
    _id: "c2",
    caseId: "LNL-2607-0144",
    serviceSlug: "property-verification",
    service: { name: "Property Verification", slug: "property-verification" },
    city: "Jalandhar",
    state: "Punjab",
    status: "waiting_for_lawyer",
    description: "Title search for 13 years before purchase. Plot in Model Town.",
    details: { yearsToSearch: "13" },
    documents: [{ _id: "d3", name: "sale-agreement-draft.pdf", mime: "application/pdf", size: 118220, uploadedBy: "customer", isDeliverable: false }],
    assignment: { round: 2, tier: "nearby_cities", windowExpiresAt: mins(1.6) },
    payment: { amount: 6000, lawyerPayout: 4800, status: "held" },
    createdAt: ago(0.4),
  },
  {
    _id: "c3",
    caseId: "LNL-2607-0139",
    serviceSlug: "mutation",
    service: { name: "Mutation", slug: "mutation" },
    city: "Amritsar",
    state: "Punjab",
    status: "in_progress",
    description: "Mutation after inheritance. Khasra 412/2, village Verka.",
    details: { khasraNumber: "412/2", village: "Verka" },
    documents: [{ _id: "d4", name: "jamabandi.pdf", mime: "application/pdf", size: 902441, uploadedBy: "customer", isDeliverable: false }],
    assignment: { round: 1, tier: "same_city", windowExpiresAt: null },
    payment: { amount: 3500, lawyerPayout: 2800, status: "held" },
    assignedAt: ago(20),
    deadline: mins(60 * 48),
    createdAt: ago(22),
  },
  {
    _id: "c4",
    caseId: "LNL-2607-0131",
    serviceSlug: "sale-deed",
    service: { name: "Sale Deed", slug: "sale-deed" },
    city: "Amritsar",
    state: "Punjab",
    status: "need_more_documents",
    statusNote: "Need the seller's PAN copy and the latest tax receipt.",
    description: "Sale deed drafting for a commercial plot on GT Road.",
    details: { considerationValue: "8500000" },
    documents: [{ _id: "d5", name: "prior-deed.pdf", mime: "application/pdf", size: 1402441, uploadedBy: "customer", isDeliverable: false }],
    assignment: { round: 1, tier: "same_city", windowExpiresAt: null },
    payment: { amount: 4500, lawyerPayout: 3600, status: "held" },
    assignedAt: ago(50),
    deadline: mins(-120), // deliberately overdue, to show the late state
    createdAt: ago(54),
  },
  {
    _id: "c5",
    caseId: "LNL-2606-0098",
    serviceSlug: "legal-notice",
    service: { name: "Legal Notice", slug: "legal-notice" },
    city: "Amritsar",
    state: "Punjab",
    status: "completed",
    description: "Legal notice to a neighbour over boundary encroachment.",
    details: {},
    documents: [
      { _id: "d6", name: "photos.zip", mime: "application/zip", size: 3402441, uploadedBy: "customer", isDeliverable: false },
      { _id: "d7", name: "legal-notice-final.pdf", mime: "application/pdf", size: 210441, uploadedBy: "lawyer", isDeliverable: true },
    ],
    assignment: { round: 1, tier: "same_city", windowExpiresAt: null },
    payment: { amount: 2500, lawyerPayout: 2000, status: "released", releasedAt: ago(300) },
    completedAt: ago(310),
    createdAt: ago(400),
  },
];

let CHATS = [
  { _id: "ch1", case: { _id: "c3", caseId: "LNL-2607-0139", serviceSlug: "mutation", status: "in_progress", city: "Amritsar" }, lastMessage: "I've attached the jamabandi copy.", lastMessageAt: ago(2), unreadByLawyer: 2, isClosed: false },
  { _id: "ch2", case: { _id: "c4", caseId: "LNL-2607-0131", serviceSlug: "sale-deed", status: "need_more_documents", city: "Amritsar" }, lastMessage: "Sure, I'll get the PAN copy today.", lastMessageAt: ago(9), unreadByLawyer: 0, isClosed: false },
];

let MESSAGES = {
  c3: [
    { _id: "m1", senderType: "system", text: "Case assigned. Chat is open until the case is completed.", createdAt: ago(20) },
    { _id: "m2", senderType: "customer", text: "Hello sir, I need the mutation done for my late father's plot.", createdAt: ago(19) },
    { _id: "m3", senderType: "lawyer", text: "Understood. Please share the jamabandi and the death certificate.", createdAt: ago(18) },
    { _id: "m4", senderType: "customer", text: "I've attached the jamabandi copy.", fileName: "jamabandi.pdf", createdAt: ago(2) },
  ],
  c4: [
    { _id: "m5", senderType: "system", text: "Case assigned. Chat is open until the case is completed.", createdAt: ago(50) },
    { _id: "m6", senderType: "lawyer", text: "I'll need the seller's PAN copy and the latest tax receipt to proceed.", createdAt: ago(10) },
    { _id: "m7", senderType: "customer", text: "Sure, I'll get the PAN copy today.", createdAt: ago(9) },
  ],
};

const delay = (ms = 260) => new Promise((r) => setTimeout(r, ms));
const live = (c) =>
  c.status === "waiting_for_lawyer" &&
  c.assignment.windowExpiresAt &&
  new Date(c.assignment.windowExpiresAt) > now();

export async function mockFetch(path, opts = {}) {
  await delay();
  const method = opts.method || "GET";
  const serverTime = now().toISOString();

  if (path === "/lawyers/login") {
    return { success: true, token: "mock-token", lawyer: LAWYER };
  }
  if (path === "/lawyers/forgot-password") {
    return { success: true, message: "If that email is registered, a reset link is on its way." };
  }
  if (path === "/lawyers/reset-password") {
    return { success: true, message: "Password updated. You can now sign in." };
  }
  if (path === "/lawyers/register") {
    return { success: true, token: "mock-token", lawyer: { ...LAWYER, status: "pending" } };
  }
  if (path === "/lawyers/me") return { success: true, lawyer: LAWYER };
  if (path === "/lawyers/me" && method === "PATCH") {
    Object.assign(LAWYER, opts.body);
    return { success: true, lawyer: LAWYER };
  }
  if (path === "/lawyers/services") return { success: true, services: SERVICES };

  if (path === "/lawyers/dashboard") {
    return {
      success: true,
      stats: {
        newRequests: CASES.filter(live).length,
        activeCases: CASES.filter((c) =>
          ["lawyer_assigned", "in_progress", "need_more_documents"].includes(c.status),
        ).length,
        completedCases: CASES.filter((c) => c.status === "completed").length,
        unreadChats: CHATS.filter((c) => c.unreadByLawyer > 0).length,
        earnedTotal: 2000,
        pendingPayout: 10400,
      },
    };
  }

  if (path.match(/^\/lawyers\/queries\/[^/]+\/report$/) && method === "POST") {
    return { success: true };
  }
  if (path.startsWith("/lawyers/queries") && method === "POST") {
    return {
      success: true,
      query: {
        _id: "lq1", status: "answered", lawyer: "me",
        replies: [{ from: "lawyer", text: "(your reply)", at: new Date().toISOString() }],
      },
    };
  }
  // Single query thread (e.g. /lawyers/queries/lq1) — must come before the list.
  if (path.match(/^\/lawyers\/queries\/[^/]+$/)) {
    return {
      success: true,
      query: {
        _id: "lq1",
        subject: "Mutation after inheritance",
        message: "My father passed away and I need the plot mutated to my name. Khasra 412/2, village Verka. What documents do I need?",
        serviceSlug: "mutation", city: "Amritsar", state: "Punjab",
        raisedFrom: "customer", status: "assigned", lawyer: "me",
        chatStarted: true, isFrozen: false,
        replies: [
          { _id: "r1", from: "lawyer", text: "Happy to help. You'll need the death certificate, legal heir certificate, and the last mutation record.", at: new Date(Date.now() - 3000000).toISOString() },
          { _id: "r2", from: "user", text: "Thank you! I have the death certificate. How do I get the legal heir certificate?", at: new Date(Date.now() - 1800000).toISOString() },
        ],
        createdAt: new Date(Date.now() - 3600000).toISOString(),
      },
    };
  }
  if (path.startsWith("/lawyers/queries")) {
    return {
      success: true,
      queries: [
        {
          _id: "lq1",
          subject: "Mutation after inheritance",
          message: "My father passed away and I need the plot mutated to my name. Khasra 412/2, village Verka. What documents do I need?",
          serviceSlug: "mutation",
          city: "Amritsar", state: "Punjab", raisedFrom: "customer",
          document: { url: null, name: "" }, status: "open", replies: [],
          createdAt: new Date(Date.now() - 3600000).toISOString(),
          lastActivityAt: new Date(Date.now() - 3600000).toISOString(),
        },
        {
          _id: "lq2", subject: "",
          message: "Is a registered sale agreement mandatory before the sale deed for a residential plot?",
          serviceSlug: "agreement-to-sell",
          city: "Jalandhar", state: "Punjab", raisedFrom: "owner",
          document: { url: null, name: "" }, status: "open", replies: [],
          createdAt: new Date(Date.now() - 7200000).toISOString(),
          lastActivityAt: new Date(Date.now() - 7200000).toISOString(),
        },
      ],
    };
  }

  if (path === "/lawyers/requests") {
    return { success: true, requests: CASES.filter(live), serverTime };
  }

  if (path.startsWith("/lawyers/cases?")) {
    const status = new URLSearchParams(path.split("?")[1]).get("status");
    const filtered = CASES.filter((c) =>
      status === "completed"
        ? c.status === "completed"
        : ["lawyer_assigned", "in_progress", "need_more_documents"].includes(c.status),
    );
    return { success: true, cases: filtered, total: filtered.length, page: 1 };
  }

  const caseMatch = path.match(/^\/lawyers\/cases\/([^/?]+)$/);
  if (caseMatch) {
    const c = CASES.find((x) => x._id === caseMatch[1]);
    if (!c) throw new Error("Case not found");
    return { success: true, case: c, serverTime };
  }

  const accept = path.match(/^\/lawyers\/cases\/([^/]+)\/accept$/);
  if (accept) {
    const c = CASES.find((x) => x._id === accept[1]);
    if (!live(c)) {
      const e = new Error("The window to accept this case has closed.");
      e.reason = "window_closed";
      throw e;
    }
    c.status = "lawyer_assigned";
    c.assignedAt = serverTime;
    c.deadline = mins(60 * 72);
    c.assignment.windowExpiresAt = null;
    return { success: true, case: c };
  }

  const reject = path.match(/^\/lawyers\/cases\/([^/]+)\/reject$/);
  if (reject) {
    CASES = CASES.filter((x) => x._id !== reject[1]);
    return { success: true };
  }

  const setStatus = path.match(/^\/lawyers\/cases\/([^/]+)\/status$/);
  if (setStatus) {
    const c = CASES.find((x) => x._id === setStatus[1]);
    c.status = opts.body.status;
    c.statusNote = opts.body.note || "";
    return { success: true, case: c };
  }

  const complete = path.match(/^\/lawyers\/cases\/([^/]+)\/complete$/);
  if (complete) {
    const c = CASES.find((x) => x._id === complete[1]);
    if (!c.documents.some((d) => d.isDeliverable)) {
      throw new Error("Upload the final document before marking this complete.");
    }
    c.status = "completed";
    c.completedAt = serverTime;
    return { success: true, case: c };
  }

  const deliver = path.match(/^\/lawyers\/cases\/([^/]+)\/deliverable$/);
  if (deliver) {
    const c = CASES.find((x) => x._id === deliver[1]);
    for (const f of opts.body.getAll("files")) {
      c.documents.push({
        _id: `d${Math.random()}`,
        name: f.name,
        mime: f.type,
        size: f.size,
        uploadedBy: "lawyer",
        isDeliverable: true,
      });
    }
    return { success: true, documents: c.documents };
  }

  if (path === "/lawyers/chats") return { success: true, chats: CHATS };

  const msgs = path.match(/^\/lawyers\/chats\/([^/]+)\/messages$/);
  if (msgs && method === "GET") {
    const chat = CHATS.find((c) => c.case._id === msgs[1]);
    if (chat) chat.unreadByLawyer = 0;
    return { success: true, chat, messages: MESSAGES[msgs[1]] || [] };
  }
  if (msgs && method === "POST") {
    const caseId = msgs[1];
    const text = opts.body.get("text") || "";
    // Mirrors utils/contactMasker.js so the masking warning is demoable.
    const masked = text
      .replace(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi, "[email hidden]")
      .replace(/\b[6-9]\d{9}\b|\b\d{8,}\b/g, "[contact hidden]");
    const wasMasked = masked !== text;
    const m = { _id: `m${Math.random()}`, senderType: "lawyer", text: masked, createdAt: serverTime };
    MESSAGES[caseId] = [...(MESSAGES[caseId] || []), m];
    const chat = CHATS.find((c) => c.case._id === caseId);
    if (chat) { chat.lastMessage = masked.slice(0, 120); chat.lastMessageAt = serverTime; }
    return { success: true, message: m, masked: wasMasked ? ["phone"] : null };
  }

  const poll = path.match(/^\/lawyers\/chats\/([^/]+)\/poll/);
  if (poll) return { success: true, messages: [], serverTime };

  if (path === "/lawyers/earnings") {
    return {
      success: true,
      entries: CASES.filter((c) => ["held", "released"].includes(c.payment.status)).map((c) => ({
        caseId: c.caseId,
        service: c.service.name,
        amount: c.payment.lawyerPayout,
        status: c.payment.status,
        at: c.payment.releasedAt || c.completedAt || c.createdAt,
      })),
      byMonth: [
        { year: 2026, month: 3, total: 14200, cases: 5 },
        { year: 2026, month: 4, total: 21800, cases: 8 },
        { year: 2026, month: 5, total: 18400, cases: 6 },
        { year: 2026, month: 6, total: 26900, cases: 9 },
        { year: 2026, month: 7, total: 2000, cases: 1 },
      ],
    };
  }

  if (path === "/lawyers/notifications") {
    return { success: true, notifications: [], unreadCount: 0 };
  }
  if (path === "/lawyers/notifications/read-all") return { success: true };

  throw new Error(`Mock has no handler for ${method} ${path}`);
}
