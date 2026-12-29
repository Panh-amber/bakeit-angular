const http = require('http');
const fs = require('fs/promises');
const path = require('path');
const crypto = require('crypto');

const ROOT_DIR = path.join(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist', 'bakeit', 'browser');
const DATASETS_DIR = process.env.DATASETS_DIR || path.join(ROOT_DIR, 'datasets');
const MEMBERS_FILE = path.join(DATASETS_DIR, 'Members.json');
const ORDERS_FILE = path.join(DATASETS_DIR, 'Orders.json');
const PRODUCT_REQUESTS_FILE = path.join(DATASETS_DIR, 'ProductRequest.json');
const SUPPORT_REQUESTS_FILE = path.join(DATASETS_DIR, 'SupportRequest.json');
const COMMUNITY_POSTS_FILE = path.join(DATASETS_DIR, 'CommunityPost.json');
const PORT = Number(process.env.PORT) || 8080;

const MIME_TYPES = {
  '.css': 'text/css; charset=utf-8',
  '.gif': 'image/gif',
  '.html': 'text/html; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webp': 'image/webp'
};

function sendJson(res, status, payload) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

async function readJsonBody(req) {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function readList(file) {
  const data = JSON.parse(await fs.readFile(file, 'utf8'));
  return Array.isArray(data) ? data : [];
}

async function writeList(file, rows) {
  await fs.writeFile(file, JSON.stringify(rows, null, 2) + '\n', 'utf8');
}

const readMembers = () => readList(MEMBERS_FILE);
const writeMembers = rows => writeList(MEMBERS_FILE, rows);
const readOrders = () => readList(ORDERS_FILE);
const writeOrders = rows => writeList(ORDERS_FILE, rows);
const readProductRequests = () => readList(PRODUCT_REQUESTS_FILE);
const writeProductRequests = rows => writeList(PRODUCT_REQUESTS_FILE, rows);
const readSupportRequests = () => readList(SUPPORT_REQUESTS_FILE);
const writeSupportRequests = rows => writeList(SUPPORT_REQUESTS_FILE, rows);
const readCommunityPosts = () => readList(COMMUNITY_POSTS_FILE);
const writeCommunityPosts = rows => writeList(COMMUNITY_POSTS_FILE, rows);

/* ----- Phiên đăng nhập (lưu trong bộ nhớ, mất khi khởi động lại server) ----- */
const sessions = new Map();

function createSession(data) {
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, data);
  return token;
}

function getSession(req) {
  const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
  return match ? sessions.get(match[1]) || null : null;
}

function isAdmin(req) {
  const session = getSession(req);
  return Boolean(session && session.type === 'admin');
}

/** Không bao giờ trả mật khẩu về trình duyệt. */
function withoutPassword(row) {
  if (!row || typeof row !== 'object') return row;
  const { Password, ...rest } = row;
  return rest;
}

/* ----- Các dataset được đọc/ghi qua /api/data/:name ----- */
const DATASETS = {
  Products: { id: 'id', public: true },
  BlogPost: { id: 'BlogID', public: true },
  Administrator: { id: 'AdminID' },
  Banners: { id: 'BannerID' },
  Cart: { id: 'CartID' },
  CartItems: { id: 'CartItemID' },
  Categories: { id: 'CategoryID' },
  Customers: { id: 'CustomerID' },
  Feedback: { id: 'FeedbackID' },
  Inventory: { id: 'InventoryID' },
  Orders: { id: 'OrderID' },
  ProductAttributes: { id: 'AttributeID' },
  ProductBatch: { id: 'BatchID' },
  ProductPrices: { id: 'ProductID' },
  Promotion: { id: 'PromotionID' },
  Settings: {},
  SupportRequest: { id: 'RequestID' },
};

async function handleData(req, res, pathname) {
  const [name, rowId] = pathname.slice('/api/data/'.length).split('/').map(decodeURIComponent);
  const dataset = Object.hasOwn(DATASETS, name) ? DATASETS[name] : null;
  if (!dataset) return sendJson(res, 404, { message: 'Không có dataset này.' });
  if (!isAdmin(req) && !(dataset.public && req.method === 'GET')) {
    return sendJson(res, 401, { message: 'Cần đăng nhập quản trị.' });
  }

  const file = path.join(DATASETS_DIR, name + '.json');
  if (req.method === 'GET' && !rowId) {
    const data = JSON.parse(await fs.readFile(file, 'utf8'));
    return sendJson(res, 200, Array.isArray(data) ? data.map(withoutPassword) : data);
  }

  // Settings là một object duy nhất, không phải danh sách
  if (!dataset.id) {
    if (req.method !== 'PUT') return sendJson(res, 405, { message: 'Method not allowed.' });
    const body = await readJsonBody(req);
    if (!Array.isArray(body.members) || !body.general) return sendJson(res, 400, { message: 'Dữ liệu cài đặt không hợp lệ.' });
    await fs.writeFile(file, JSON.stringify(body, null, 2) + '\n', 'utf8');
    return sendJson(res, 200, body);
  }

  const sameId = row => String(row[dataset.id]) === String(rowId);

  if (req.method === 'PUT' && rowId) {
    const body = await readJsonBody(req);
    if (!sameId(body)) return sendJson(res, 400, { message: 'ID không khớp.' });
    if (body.Password === '') delete body.Password;
    const rows = await readList(file);
    const index = rows.findIndex(sameId);
    const saved = index >= 0 ? { ...rows[index], ...body } : body;
    if (index >= 0) rows[index] = saved;
    else rows.unshift(saved);
    await writeList(file, rows);
    return sendJson(res, 200, withoutPassword(saved));
  }

  if (req.method === 'DELETE' && rowId) {
    const rows = await readList(file);
    await writeList(file, rows.filter(row => !sameId(row)));
    return sendJson(res, 200, { ok: true });
  }

  return sendJson(res, 405, { message: 'Method not allowed.' });
}

/** Khách được xem/hủy đơn khi là chủ tài khoản hoặc biết đúng SĐT/email nhận hàng. */
function canAccessOrder(req, order, contact) {
  if (isAdmin(req)) return true;
  const session = getSession(req);
  if (session && ownsOrder(session, order)) return true;
  const value = String(contact || '').trim().toLowerCase();
  if (!value) return false;
  return value === String(order.ReceiverPhone || '').trim() || value === normalizeEmail(order.ReceiverEmail);
}

function ownsOrder(session, order) {
  if (session.type !== 'member') return false;
  return Number(order.CustomerID) === Number(session.customerId) || (order.ReceiverEmail && normalizeEmail(order.ReceiverEmail) === session.email);
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function paymentMethodLabel(method) {
  if (method === 'MOMO') return 'MoMo';
  if (method === 'BANK_QR') return 'BankTransfer';
  return 'COD';
}

function makeTrackingCode(orderId, method) {
  if (method === 'COD') return `GHN26BAK${orderId}`;
  if (method === 'MOMO') return `GHTK26BAK${orderId}`;
  return `SE26BAK${orderId}`;
}

function sameOrderId(order, orderId) {
  const id = String(orderId || '').trim();
  return String(order.OrderID || '') === id || String(order.PublicOrderCode || '') === id;
}

function nowString() {
  const d = new Date();
  const pad = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

async function handleApi(req, res, pathname) {
  if (pathname.startsWith('/api/data/')) return handleData(req, res, pathname);

  if (req.method === 'POST' && pathname === '/api/admin/login') {
    const body = await readJsonBody(req);
    const email = normalizeEmail(body.Email);
    const admins = await readList(path.join(DATASETS_DIR, 'Administrator.json'));
    const admin = admins.find(item => normalizeEmail(item.Email) === email);
    if (!admin || admin.Password !== String(body.Password || '')) {
      return sendJson(res, 401, { message: 'Email or password is incorrect.' });
    }
    if (admin.AdminStatus !== 'Active') {
      return sendJson(res, 403, { message: 'This administrator account is not active.' });
    }
    const token = createSession({ type: 'admin', adminId: admin.AdminID });
    return sendJson(res, 200, { token, admin: withoutPassword(admin) });
  }

  if (req.method === 'POST' && pathname === '/api/logout') {
    const match = /^Bearer (.+)$/.exec(req.headers.authorization || '');
    if (match) sessions.delete(match[1]);
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'POST' && pathname === '/api/members/login') {
    const body = await readJsonBody(req);
    const email = normalizeEmail(body.Email);
    const member = (await readMembers()).find(item => normalizeEmail(item.Email) === email);
    if (!member || member.Password !== String(body.Password || '')) {
      return sendJson(res, 401, { message: 'Email hoặc mật khẩu không chính xác!' });
    }
    if (member.Status === 'Blocked') {
      return sendJson(res, 403, { message: 'Tài khoản này đang bị khóa!' });
    }
    const customers = await readList(path.join(DATASETS_DIR, 'Customers.json'));
    const customer = customers.find(item => normalizeEmail(item.Email) === email) || {};
    const token = createSession({ type: 'member', email, customerId: member.CustomerID });
    return sendJson(res, 200, {
      token,
      member: {
        CustomerID: member.CustomerID,
        Email: member.Email,
        FullName: member.FullName || customer.FullName || member.Email.split('@')[0],
        Phone: member.Phone || customer.Phone || '',
        LoyaltyPoint: Number(customer.LoyaltyPoint) || 0
      }
    });
  }

  if (req.method === 'POST' && pathname === '/api/members/register') {
    const body = await readJsonBody(req);
    const email = normalizeEmail(body.Email);
    const fullName = String(body.FullName || '').trim();
    const phone = String(body.Phone || '').trim();
    const password = String(body.Password || '');

    if (!fullName || !email || !phone || password.length < 6) {
      return sendJson(res, 400, { message: 'Thông tin đăng ký không hợp lệ.' });
    }

    const members = await readMembers();
    const emailExists = members.some(member => normalizeEmail(member.Email) === email);
    if (emailExists) {
      return sendJson(res, 409, { message: 'Email này đã được đăng ký.' });
    }

    const nextMemberId = members.reduce((max, member) => Math.max(max, Number(member.MemberID) || 0), 0) + 1;
    const customers = await readList(path.join(DATASETS_DIR, 'Customers.json'));
    // Tính cả Customers.json để mã khách mới không trùng khách đã có
    const nextCustomerId = [...members, ...customers].reduce((max, item) => Math.max(max, Number(item.CustomerID) || 1000), 1000) + 1;
    const now = new Date().toISOString();
    const newMember = {
      MemberID: nextMemberId,
      CustomerID: nextCustomerId,
      FullName: fullName,
      Email: email,
      Phone: phone,
      Password: password,
      Role: 'Customer',
      Status: 'Active',
      CreatedAt: now,
      UpdatedAt: now
    };

    members.push(newMember);
    await writeMembers(members);
    return sendJson(res, 201, withoutPassword(newMember));
  }

  if (req.method === 'PATCH' && pathname === '/api/members/password') {
    const body = await readJsonBody(req);
    const email = normalizeEmail(body.Email);
    const password = String(body.Password || '');

    if (!email || password.length < 6) {
      return sendJson(res, 400, { message: 'Thông tin đặt lại mật khẩu không hợp lệ.' });
    }

    const members = await readMembers();
    const member = members.find(item => normalizeEmail(item.Email) === email);
    if (!member) return sendJson(res, 404, { message: 'Không tìm thấy tài khoản với email này.' });
    if (member.Status === 'Blocked') return sendJson(res, 403, { message: 'Tài khoản này đang bị khóa.' });

    // Đổi mật khẩu trong trang tài khoản phải nhập đúng mật khẩu hiện tại
    if (body.CurrentPassword !== undefined && member.Password !== String(body.CurrentPassword)) {
      return sendJson(res, 403, { message: 'Mật khẩu hiện tại không đúng.' });
    }

    member.Password = password;
    member.UpdatedAt = new Date().toISOString();
    await writeMembers(members);
    return sendJson(res, 200, withoutPassword(member));
  }

  if (req.method === 'GET' && pathname === '/api/orders/mine') {
    const session = getSession(req);
    if (!session || session.type !== 'member') return sendJson(res, 401, { message: 'Vui lòng đăng nhập.' });
    return sendJson(res, 200, (await readOrders()).filter(order => ownsOrder(session, order)));
  }

  if (req.method === 'POST' && pathname === '/api/orders/lookup') {
    const body = await readJsonBody(req);
    const code = String(body.code || '').trim().replace(/^#/, '');
    const order = (await readOrders()).find(item => sameOrderId(item, code) && canAccessOrder(req, item, body.contact));
    if (!order) return sendJson(res, 404, { message: 'Không tìm thấy đơn hàng phù hợp.' });
    return sendJson(res, 200, order);
  }

  if (req.method === 'PATCH' && pathname.match(/^\/api\/orders\/[^/]+\/cancel$/)) {
    const orderId = decodeURIComponent(pathname.split('/')[3] || '');
    const body = await readJsonBody(req);
    const orders = await readOrders();
    const order = orders.find(item => sameOrderId(item, orderId));

    if (!order) {
      return sendJson(res, 404, { message: 'Không tìm thấy đơn hàng cần hủy.' });
    }

    if (!canAccessOrder(req, order, body.contact)) {
      return sendJson(res, 403, { message: 'Bạn không có quyền hủy đơn hàng này.' });
    }
    if (order.OrderStatus === 'Completed' || ['Shipping', 'Delivered'].includes(order.Fulfillment && order.Fulfillment.DeliveryStatus)) {
      return sendJson(res, 409, { message: 'Đơn hàng đang giao hoặc đã hoàn thành nên không thể hủy.' });
    }

    if (order.OrderStatus === 'Cancelled') {
      return sendJson(res, 200, order);
    }

    const now = new Date().toISOString();
    order.OrderStatus = 'Cancelled';
    order.CancelledAt = now;
    order.CancelReason = String(body.reason || '').trim();
    order.TrackingCode = null;
    order.ShippingCarrier = null;
    order.Fulfillment = Object.assign({}, order.Fulfillment || {}, {
      PackedAt: null,
      SentDate: null,
      ReceivedDate: null,
      DeliveryStatus: 'Cancelled'
    });

    if (order.Payment) {
      order.Payment.PaymentStatus = 'Failed';
    }

    await writeOrders(orders);
    return sendJson(res, 200, order);
  }

  if (req.method === 'POST' && pathname === '/api/orders') {
    const body = await readJsonBody(req);
    const receiverName = String(body.fullname || body.ReceiverName || '').trim();
    const receiverPhone = String(body.phone || body.ReceiverPhone || '').trim();
    const shippingAddress = String(body.address || body.ShippingAddress || '').trim();
    const email = normalizeEmail(body.email || body.accountEmail);
    const items = Array.isArray(body.items) ? body.items : [];

    if (!receiverName || !receiverPhone || !shippingAddress || items.length === 0) {
      return sendJson(res, 400, { message: 'Thông tin đơn hàng không hợp lệ.' });
    }

    const orders = await readOrders();
    const members = await readMembers();
    const matchedMember = email ? members.find(member => normalizeEmail(member.Email) === email) : null;
    const nextOrderId = orders.reduce((max, order) => Math.max(max, Number(order.OrderID) || 0), 8000) + 1;
    const nextPaymentId = orders.reduce((max, order) => Math.max(max, Number(order.Payment && order.Payment.PaymentID) || 0), 8200) + 1;
    const subtotal = Number(body.subtotal) || items.reduce((sum, item) => sum + ((Number(item.price) || 0) * (Number(item.qty) || 1)), 0);
    const discount = Number(body.discount) || 0;
    const total = Math.max(0, Number(body.total) || (subtotal - discount));
    const paymentMethod = paymentMethodLabel(body.paymentMethod);
    const now = new Date().toISOString();
    const orderItems = items.map((item, index) => {
      const quantity = Number(item.qty || item.Quantity) || 1;
      const unitPrice = Number(item.price || item.UnitPrice) || 0;
      return {
        OrderItemID: nextOrderId * 10 + index + 1,
        ProductID: Number(item.id || item.ProductID) || 0,
        ProductName: item.title || item.ProductName || 'Unnamed product',
        Quantity: quantity,
        UnitPrice: unitPrice,
        Subtotal: Number(item.subtotal || item.Subtotal) || unitPrice * quantity
      };
    });

    const newOrder = {
      OrderID: nextOrderId,
      PublicOrderCode: body.id || null,
      CustomerID: Number(body.CustomerID || (matchedMember && matchedMember.CustomerID)) || null,
      OrderDate: now,
      OrderStatus: 'Processing',
      TrackingCode: makeTrackingCode(nextOrderId, body.paymentMethod),
      ShippingCarrier: body.paymentMethod === 'BANK_QR' ? 'Shopee Express' : 'GHN',
      ShippingAddress: shippingAddress,
      ReceiverName: receiverName,
      ReceiverPhone: receiverPhone,
      ReceiverEmail: email || null,
      Notes: String(body.notes || '').trim(),
      CouponCode: body.couponCode || '',
      DiscountAmount: discount,
      OriginalSubtotal: subtotal,
      ShippingFee: 0,
      OrderItems: orderItems,
      Payment: {
        PaymentID: nextPaymentId,
        PaymentMethod: paymentMethod,
        PaymentStatus: paymentMethod === 'COD' ? 'Pending' : 'Paid',
        PaymentDate: paymentMethod === 'COD' ? null : now,
        PaymentAmount: total,
        TransactionCode: paymentMethod === 'COD' ? null : `TXN${Date.now()}`
      },
      Fulfillment: {
        PackedAt: null,
        SentDate: null,
        ReceivedDate: null,
        DeliveryStatus: 'Pending'
      },
      ReturnRequest: null
    };

    orders.unshift(newOrder);
    await writeOrders(orders);
    return sendJson(res, 201, newOrder);
  }

  if (req.method === 'GET' && pathname === '/api/product-requests') {
    if (!isAdmin(req)) return sendJson(res, 401, { message: 'Cần đăng nhập quản trị.' });
    return sendJson(res, 200, await readProductRequests());
  }

  if (req.method === 'POST' && pathname === '/api/product-requests') {
    const body = await readJsonBody(req);
    const productName = String(body.ProductName || body.productName || '').trim();
    const email = normalizeEmail(body.Email || body.email);
    const note = String(body.Note || body.note || '').trim();

    if (!productName || !email) {
      return sendJson(res, 400, { message: 'Thông tin yêu cầu sản phẩm không hợp lệ.' });
    }

    const requests = await readProductRequests();
    const nextRequestId = requests.reduce((max, item) => Math.max(max, Number(item.RequestID) || 0), 0) + 1;
    const newRequest = {
      RequestID: nextRequestId,
      ProductName: productName,
      Email: email,
      Note: note,
      RequestStatus: 'New',
      CreatedAt: new Date().toISOString(),
      UpdatedAt: null
    };

    requests.unshift(newRequest);
    await writeProductRequests(requests);
    return sendJson(res, 201, newRequest);
  }

  if (req.method === 'POST' && pathname === '/api/support-requests') {
    const body = await readJsonBody(req);
    const customerName = String(body.CustomerName || body.customerName || '').trim();
    const customerEmail = normalizeEmail(body.CustomerEmail || body.customerEmail);
    const requestContent = String(body.RequestContent || body.requestContent || '').trim();
    const requestType = String(body.RequestType || body.requestType || 'Support').trim();

    if (!customerName || !customerEmail || !requestContent) {
      return sendJson(res, 400, { message: 'Thông tin yêu cầu hỗ trợ không hợp lệ.' });
    }

    const requests = await readSupportRequests();
    const nextRequestId = requests.reduce((max, item) => Math.max(max, Number(item.RequestID) || 0), 7000) + 1;
    const newRequest = {
      RequestID: nextRequestId,
      CustomerID: Number(body.CustomerID || body.customerId) || null,
      CustomerName: customerName,
      CustomerEmail: customerEmail,
      CustomerPhone: String(body.CustomerPhone || body.customerPhone || '').trim(),
      OrderID: Number(body.OrderID || body.orderId) || null,
      RequestType: requestType,
      RequestContent: requestContent,
      RequestStatus: 'Open',
      CreatedAt: new Date().toISOString(),
      ResolvedAt: null
    };

    requests.unshift(newRequest);
    await writeSupportRequests(requests);
    return sendJson(res, 201, newRequest);
  }

  if (req.method === 'GET' && pathname === '/api/community-posts') {
    const posts = await readCommunityPosts();
    return sendJson(res, 200, isAdmin(req) ? posts : posts.map(({ CustomerEmail, ...post }) => post));
  }

  if (req.method === 'POST' && pathname === '/api/community-posts') {
    const body = await readJsonBody(req);
    const content = String(body.Content || body.content || '').trim();
    const blogId = Number(body.BlogID || body.blogId) || null;

    if (!content || !blogId) {
      return sendJson(res, 400, { message: 'Thông tin bình luận blog không hợp lệ.' });
    }

    const posts = await readCommunityPosts();
    const nextPostId = posts.reduce((max, post) => Math.max(max, Number(post.PostID) || 0), 0) + 1;
    const newPost = {
      PostID: nextPostId,
      CustomerID: Number(body.CustomerID || body.customerId) || null,
      CustomerName: String(body.CustomerName || body.customerName || 'Khách hàng').trim(),
      CustomerEmail: normalizeEmail(body.CustomerEmail || body.customerEmail),
      AdminID: null,
      ParentPostID: null,
      BlogID: blogId,
      BlogTitle: String(body.BlogTitle || body.blogTitle || '').trim(),
      SourceType: 'BlogComment',
      Content: content,
      CreatedAt: nowString(),
      PostStatus: 'Published'
    };

    posts.push(newPost);
    await writeCommunityPosts(posts);
    return sendJson(res, 201, newPost);
  }

  if (req.method === 'DELETE' && pathname.match(/^\/api\/community-posts\/\d+$/)) {
    if (!isAdmin(req)) return sendJson(res, 401, { message: 'Cần đăng nhập quản trị.' });
    const postId = Number(pathname.split('/')[3]);
    const posts = await readCommunityPosts();
    await writeCommunityPosts(posts.filter(post => Number(post.PostID) !== postId && Number(post.ParentPostID) !== postId));
    return sendJson(res, 200, { ok: true });
  }

  if (req.method === 'POST' && pathname.match(/^\/api\/community-posts\/[^/]+\/replies$/)) {
    if (!isAdmin(req)) return sendJson(res, 401, { message: 'Cần đăng nhập quản trị.' });
    const parentPostId = Number(decodeURIComponent(pathname.split('/')[3] || ''));
    const body = await readJsonBody(req);
    const content = String(body.Content || body.content || '').trim();

    if (!parentPostId || !content) {
      return sendJson(res, 400, { message: 'Thông tin trả lời không hợp lệ.' });
    }

    const posts = await readCommunityPosts();
    const parent = posts.find(post => Number(post.PostID) === parentPostId);
    if (!parent) {
      return sendJson(res, 404, { message: 'Không tìm thấy bình luận cần trả lời.' });
    }

    const nextPostId = posts.reduce((max, post) => Math.max(max, Number(post.PostID) || 0), 0) + 1;
    const reply = {
      PostID: nextPostId,
      CustomerID: null,
      CustomerName: null,
      CustomerEmail: null,
      AdminID: Number(body.AdminID || body.adminId) || 1,
      ParentPostID: parentPostId,
      BlogID: parent.BlogID || null,
      BlogTitle: parent.BlogTitle || '',
      SourceType: parent.SourceType || 'BlogComment',
      Content: content,
      CreatedAt: nowString(),
      PostStatus: 'Published'
    };

    posts.push(reply);
    await writeCommunityPosts(posts);
    return sendJson(res, 201, reply);
  }

  return sendJson(res, 404, { message: 'API route not found.' });
}

/** Phục vụ bản build Angular; mọi đường dẫn không phải file trả về index.html (SPA). */
async function serveStatic(req, res, pathname) {
  const filePath = path.normalize(path.join(DIST_DIR, decodeURIComponent(pathname)));
  if (filePath !== DIST_DIR && !filePath.startsWith(DIST_DIR + path.sep)) {
    res.writeHead(403);
    return res.end('Forbidden');
  }

  let finalPath = filePath;
  try {
    if ((await fs.stat(filePath)).isDirectory()) finalPath = path.join(DIST_DIR, 'index.html');
  } catch {
    if (path.extname(filePath)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('File not found');
    }
    finalPath = path.join(DIST_DIR, 'index.html');
  }

  try {
    const data = await fs.readFile(finalPath);
    res.writeHead(200, { 'Content-Type': MIME_TYPES[path.extname(finalPath).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Chưa có bản build. Hãy chạy "npm run build" trước, hoặc dùng "npm start" để phát triển.');
  }
}

/** Xử lý lần lượt các request ghi để hai lần ghi cùng lúc không đè mất dữ liệu của nhau. */
let writeQueue = Promise.resolve();
function inOrder(task) {
  const run = writeQueue.then(task);
  writeQueue = run.catch(() => {});
  return run;
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'GET') await handleApi(req, res, url.pathname);
      else await inOrder(() => handleApi(req, res, url.pathname));
      return;
    }

    await serveStatic(req, res, url.pathname);
  } catch (error) {
    sendJson(res, 500, { message: error.message || 'Internal server error.' });
  }
});

server.listen(PORT, () => {
  console.log(`BakeIt server running at http://localhost:${PORT}`);
});
