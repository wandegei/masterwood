const KEY = 'woodline_orders_v1';

const readAll = () => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY));
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
};

export const saveOrderSnapshot = (order) => {
  try {
    const all = readAll();
    all[order.order_ref] = order;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
};

export const getOrderSnapshot = (ref) => readAll()[ref] || null;