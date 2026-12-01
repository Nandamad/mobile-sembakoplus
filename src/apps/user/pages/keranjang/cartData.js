import api from "../../../../shared/services/api";

export const CART_UPDATED_EVENT = "sembakoplus:cart-updated";
let cartItems = [];
let cartLoaded = false;

function extractCartItems(payload) {
  // Laravel can wrap JsonResource responses in one or more `data` envelopes,
  // and nested resource collections may wrap `items` in their own `data` key.
  let cart = payload;
  for (let depth = 0; depth < 4 && cart && !cart.items; depth += 1) {
    cart = cart.data;
  }
  let items = cart?.items;
  for (let depth = 0; depth < 4 && items && !Array.isArray(items); depth += 1) {
    items = items.data;
  }
  if (!Array.isArray(items)) {
    throw new Error("Format data keranjang dari server tidak dikenali. Muat ulang halaman atau login kembali.");
  }
  return items;
}

function mapItem(item) {
  const product = item.product?.data ?? item.product ?? {};
  return {
    id: item.id,
    productVariantId: item.product_variant_id,
    productId: product.id,
    name: item.product_name,
    unit: item.variant_name,
    price: Number(item.effective_unit_price ?? item.unit_price ?? 0),
    originalPrice: Number(item.unit_price ?? 0),
    image: product.image_url ?? "",
    icon: "🛒",
    quantity: Number(item.quantity ?? 0),
    selected: true,
    stockAvailable: Number(item.stock_available ?? 0),
    isAvailable: Boolean(item.is_available),
  };
}

function setItems(items) {
  cartItems = extractCartItems(items).map(mapItem);
  cartLoaded = true;
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
  return cartItems;
}

export async function loadCart() {
  const response = await api.get("/cart");
  return setItems(response.data);
}

export function getCartItems() {
  return cartItems;
}

export function getCartCount() {
  return cartItems.reduce((total, item) => total + item.quantity, 0);
}

export async function addCartItem(product, variant = product, quantity = 1) {
  if (!localStorage.getItem("sembakoplus.auth.token")) {
    throw new Error("Silakan login sebelum menambahkan produk ke keranjang.");
  }
  const productVariantId = variant?.id;
  if (!productVariantId) throw new Error("Varian produk tidak memiliki ID backend.");

  const amount = Math.max(1, Math.floor(Number(quantity) || 1));
  const snapshot = cartItems.map((item) => ({ ...item }));
  const existing = cartItems.find((item) => Number(item.productVariantId) === Number(productVariantId));
  if (existing) {
    cartItems = cartItems.map((item) => item.id === existing.id ? { ...item, quantity: item.quantity + amount } : item);
  } else {
    cartItems = [...cartItems, {
      id: `pending-${productVariantId}`,
      productVariantId,
      productId: product.id,
      name: product.name,
      unit: variant.name ?? variant.label ?? product.unit ?? "",
      price: Number(variant.price ?? product.price ?? 0),
      originalPrice: Number(variant.original_price ?? variant.price ?? product.price ?? 0),
      image: product.image_url ?? product.image ?? "",
      icon: "🛒",
      quantity: amount,
      selected: true,
      stockAvailable: Number(variant.stock ?? 0),
      isAvailable: true,
    }];
  }
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));

  try {
    const response = await api.post("/cart/items", {
      product_variant_id: productVariantId,
      quantity: amount,
    });
    const serverItem = response.data?.data;
    if (serverItem?.id != null) {
      const confirmed = mapItem(serverItem);
      cartItems = cartItems.filter((item) =>
        Number(item.productVariantId) !== Number(productVariantId) && item.id !== `pending-${productVariantId}`
      );
      cartItems.push(confirmed);
      cartLoaded = true;
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    } else {
      await loadCart();
    }
    return cartItems;
  } catch (error) {
    cartItems = snapshot;
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    throw error;
  }
}

export async function changeCartQuantity(id, amount) {
  const current = cartItems.find((item) => String(item.id) === String(id));
  if (!current) throw new Error("Item keranjang tidak ditemukan. Muat ulang halaman lalu coba lagi.");

  const previousItems = cartItems.map((item) => ({ ...item }));
  const quantity = current.quantity + Number(amount);
  cartItems = quantity <= 0
    ? cartItems.filter((item) => String(item.id) !== String(id))
    : cartItems.map((item) => String(item.id) === String(id) ? { ...item, quantity } : item);
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));

  try {
    if (quantity <= 0) {
      await api.delete(`/cart/items/${id}`);
      return loadCart();
    }

    const response = await api.patch(`/cart/items/${id}`, { quantity });
    const serverItem = response.data?.data?.data ?? response.data?.data;
    if (serverItem?.id != null) {
      const confirmed = mapItem(serverItem);
      cartItems = cartItems.map((item) => String(item.id) === String(id) ? confirmed : item);
      window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    }

    // Reconcile with server, but do not report a false mutation failure if
    // PATCH succeeded and a follow-up GET is temporarily unavailable.
    try {
      return await loadCart();
    } catch {
      return cartItems;
    }
  } catch (error) {
    cartItems = previousItems;
    window.dispatchEvent(new Event(CART_UPDATED_EVENT));
    throw error;
  }
}

export async function setCartItemQuantity(id, quantity) {
  if (quantity <= 0) return changeCartQuantity(id, -999999);
  await api.patch(`/cart/items/${id}`, { quantity });
  return loadCart();
}

export async function removeCartItem(id) {
  await api.delete(`/cart/items/${id}`);
  return loadCart();
}

export function setCartItemSelected(id, selected) {
  cartItems = cartItems.map((item) => item.id === id ? { ...item, selected } : item);
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export function setAllCartItemsSelected(selected) {
  cartItems = cartItems.map((item) => ({ ...item, selected }));
  window.dispatchEvent(new Event(CART_UPDATED_EVENT));
}

export async function removeSelectedCartItems() {
  const selected = cartItems.filter((item) => item.selected);
  await Promise.all(selected.map((item) => api.delete(`/cart/items/${item.id}`)));
  return loadCart();
}

export function isCartLoaded() {
  return cartLoaded;
}
