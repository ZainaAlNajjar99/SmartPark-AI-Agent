const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.trim();
const USER_ID = "demo-user";

async function request(path, options = {}) {
  if (!API_BASE_URL) return null;
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
  });
  if (!response.ok) {
    let message = `تعذر الاتصال بالخادم (${response.status})`;
    try {
      const payload = await response.json();
      message = payload.detail || message;
    } catch { /* keep fallback */ }
    throw new Error(message);
  }
  if (response.status === 204) return true;
  return response.json();
}

export function isBackendConfigured() {
  return Boolean(API_BASE_URL);
}

export async function sendChatMessage({ message, conversationId, history }) {
  if (!API_BASE_URL) return demoAssistantReply(message);
  return request("/api/chat", {
    method: "POST",
    body: JSON.stringify({ message, conversationId, history, userId: USER_ID }),
  });
}

export async function getBookings() {
  if (!API_BASE_URL) return null;
  const result = await request("/api/bookings");
  return result.bookings || [];
}

export async function createBooking(booking) {
  if (!API_BASE_URL) return null;
  return request("/api/bookings", {
    method: "POST",
    body: JSON.stringify({
      locationId: booking.locationId,
      floor: booking.floor,
      slotId: booking.slotId,
      date: booking.date,
      time: booking.time,
      duration: booking.duration,
    }),
  });
}

export async function cancelBooking(bookingId) {
  if (!API_BASE_URL) return null;
  return request(`/api/bookings/${encodeURIComponent(bookingId)}`, { method: "DELETE" });
}

function demoAssistantReply(message) {
  return {
    reply: "المساعد يعمل حالياً في وضع العرض التجريبي. لتفعيل وكيل OpenAI وأدوات البحث والحجز والإلغاء، شغّل Backend وأضف VITE_API_BASE_URL إلى ملف .env.local في جذر React.",
    actions: [{ type: "navigate", page: "locations", label: "استكشف المواقع" }],
  };
}
