import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import { toast } from "react-hot-toast";
import type { pageWithLayout } from "@/layoutTypes";
import Workspace from "@/layouts/workspace";

type HubItem = {
  id: string;
  name: string;
  description?: string | null;
  priceCents: number;
  itemType: "ITEM" | "SERVICE" | "PACKAGE";
};

type HubOrder = {
  id: string;
  status: string;
  totalCents: number;
  createdAt: string;
  items: Array<{
    id: string;
    quantity: number;
    unitPriceCents: number;
    lineTotalCents: number;
    item: HubItem;
  }>;
};

const formatPrice = (priceCents: number) => `$${(priceCents / 100).toFixed(2)}`;

const HubPage: pageWithLayout = () => {
  const router = useRouter();
  const workspaceId = String(router.query.id || "");

  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [items, setItems] = useState<HubItem[]>([]);
  const [orders, setOrders] = useState<HubOrder[]>([]);
  const [newItem, setNewItem] = useState({
    name: "",
    description: "",
    priceCents: "",
    itemType: "SERVICE",
  });

  const loadHub = async () => {
    if (!workspaceId) return;

    try {
      const [statusRes, itemRes, orderRes] = await Promise.all([
        axios.get(`/api/workspace/${workspaceId}/verification`),
        axios.get(`/api/workspace/${workspaceId}/hub/items`),
        axios.get(`/api/workspace/${workspaceId}/hub/orders`),
      ]);

      setIsAdmin(Boolean(statusRes.data?.isAdmin));
      setItems(itemRes.data?.items || []);
      setOrders(orderRes.data?.orders || []);
    } catch (error: any) {
      if (error?.response?.data?.requiresVerification) {
        toast.error("Verification approval is required before accessing the Hub.");
        router.replace(`/workspace/${workspaceId}/verification?next=hub`);
        return;
      }
      toast.error("Failed to load Hub");
    }
  };

  useEffect(() => {
    if (!workspaceId) return;
    setLoading(true);
    loadHub().finally(() => setLoading(false));
  }, [workspaceId]);

  const checkout = async (itemId: string) => {
    if (!workspaceId) return;
    try {
      await axios.post(`/api/workspace/${workspaceId}/hub/checkout`, {
        items: [{ itemId, quantity: 1 }],
      });
      toast.success("Purchase completed");
      await loadHub();
    } catch (error: any) {
      if (error?.response?.data?.requiresVerification) {
        router.replace(`/workspace/${workspaceId}/verification?next=hub`);
        return;
      }
      toast.error(error?.response?.data?.error || "Checkout failed");
    }
  };

  const createItem = async () => {
    if (!workspaceId) return;
    try {
      await axios.post(`/api/workspace/${workspaceId}/hub/items`, {
        name: newItem.name,
        description: newItem.description,
        priceCents: Number(newItem.priceCents),
        itemType: newItem.itemType,
      });
      setNewItem({ name: "", description: "", priceCents: "", itemType: "SERVICE" });
      toast.success("Hub item created");
      await loadHub();
    } catch (error: any) {
      toast.error(error?.response?.data?.error || "Failed to create hub item");
    }
  };

  const recentTotal = useMemo(
    () => orders.reduce((sum, order) => sum + order.totalCents, 0),
    [orders]
  );

  return (
    <div className="pagePadding space-y-6">
      <div>
        <p className="text-xs uppercase tracking-widest text-zinc-500">Commerce</p>
        <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-100 mt-1">Hub Storefront</h1>
        <p className="text-zinc-500 dark:text-zinc-400 mt-2">Buy services, items, and packages after verification approval.</p>
      </div>

      {loading ? (
        <div className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5">Loading storefront...</div>
      ) : (
        <>
          <section className="grid md:grid-cols-3 gap-4">
            <article className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
              <p className="text-sm text-zinc-500">Available Items</p>
              <p className="text-2xl font-semibold mt-1">{items.length}</p>
            </article>
            <article className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
              <p className="text-sm text-zinc-500">Total Orders</p>
              <p className="text-2xl font-semibold mt-1">{orders.length}</p>
            </article>
            <article className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-4">
              <p className="text-sm text-zinc-500">Purchase Value</p>
              <p className="text-2xl font-semibold mt-1">{formatPrice(recentTotal)}</p>
            </article>
          </section>

          {isAdmin && (
            <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5 space-y-3">
              <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Admin: Add Hub Item</h2>
              <div className="grid md:grid-cols-2 gap-3">
                <input
                  value={newItem.name}
                  onChange={(event) => setNewItem((prev) => ({ ...prev, name: event.target.value }))}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
                  placeholder="Item name"
                />
                <input
                  value={newItem.priceCents}
                  onChange={(event) => setNewItem((prev) => ({ ...prev, priceCents: event.target.value }))}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
                  placeholder="Price in cents"
                />
                <input
                  value={newItem.description}
                  onChange={(event) => setNewItem((prev) => ({ ...prev, description: event.target.value }))}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
                  placeholder="Description"
                />
                <select
                  value={newItem.itemType}
                  onChange={(event) => setNewItem((prev) => ({ ...prev, itemType: event.target.value }))}
                  className="h-10 rounded-lg border border-zinc-300 dark:border-zinc-700 px-3 bg-white dark:bg-zinc-900"
                >
                  <option value="SERVICE">Service</option>
                  <option value="ITEM">Item</option>
                  <option value="PACKAGE">Package</option>
                </select>
              </div>
              <button onClick={createItem} className="h-10 px-4 rounded-lg bg-indigo-600 text-white hover:bg-indigo-500">
                Add to Storefront
              </button>
            </section>
          )}

          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Storefront</h2>
            {items.length === 0 ? (
              <p className="text-sm text-zinc-500 mt-3">No items are available yet.</p>
            ) : (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">
                {items.map((item) => (
                  <article key={item.id} className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4">
                    <p className="text-xs uppercase tracking-wider text-zinc-500">{item.itemType}</p>
                    <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100 mt-1">{item.name}</h3>
                    <p className="text-sm text-zinc-500 mt-2 min-h-[40px]">{item.description || "No description"}</p>
                    <div className="mt-4 flex items-center justify-between">
                      <p className="font-semibold">{formatPrice(item.priceCents)}</p>
                      <button onClick={() => checkout(item.id)} className="h-9 px-3 rounded-lg bg-emerald-600 text-white hover:bg-emerald-500">
                        Buy
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-800 p-5">
            <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Purchase History</h2>
            {orders.length === 0 ? (
              <p className="text-sm text-zinc-500 mt-3">No purchases yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {orders.map((order) => (
                  <article key={order.id} className="rounded-xl border border-zinc-200 dark:border-zinc-700 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-medium text-zinc-900 dark:text-zinc-100">Order {order.id.slice(0, 8)}</p>
                      <p className="text-sm text-zinc-500">{new Date(order.createdAt).toLocaleString()}</p>
                    </div>
                    <p className="text-sm text-zinc-500 mt-1">Status: {order.status}</p>
                    <ul className="mt-3 space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                      {order.items.map((line) => (
                        <li key={line.id} className="flex items-center justify-between">
                          <span>
                            {line.item?.name || "Item"} x {line.quantity}
                          </span>
                          <span>{formatPrice(line.lineTotalCents)}</span>
                        </li>
                      ))}
                    </ul>
                    <p className="text-sm font-semibold mt-3">Total: {formatPrice(order.totalCents)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};

HubPage.layout = Workspace;

export default HubPage;
