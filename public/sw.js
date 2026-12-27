/* Shows Cashora's reminders, even while the app is closed. */

// Which payments are due is read on the phone and never sent anywhere.
async function duePayments() {
  try {
    const cache = await caches.open("cashora-reminders");
    const saved = await cache.match("/due-payments");
    if (!saved) return "";
    const now = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
    const days = (id) =>
      Math.round((Date.parse(id) - Date.parse(today)) / 86400000);
    const soon = (await saved.json())
      .map((p) => ({ name: p.name, left: days(p.dueDate) }))
      .filter((p) => p.left <= 3);
    if (!soon.length) return "";
    const { name, left } = soon[0];
    const when =
      left < 0
        ? "is overdue"
        : left === 0
          ? "is due today"
          : left === 1
            ? "is due tomorrow"
            : `is due in ${left} days`;
    const more = soon.length > 1 ? ` (+${soon.length - 1} more)` : "";
    return `${name} ${when}${more}.`;
  } catch {
    return "";
  }
}

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
);

self.addEventListener("push", (event) => {
  let message = {};
  try {
    message = event.data.json();
  } catch {
    // Show the default text below.
  }
  event.waitUntil(
    duePayments().then((due) =>
      self.registration.showNotification(message.title || "Cashora", {
        body: [due, message.body || "Time to track your cash."]
          .filter(Boolean)
          .join(" "),
        icon: "/icons/icon-192.png",
        badge: "/icons/icon-192.png",
        tag: "cashora-reminder",
      })
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((windows) =>
        windows.length ? windows[0].focus() : self.clients.openWindow("/app")
      )
  );
});
