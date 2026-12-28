import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { apiClient } from "../api/apiClient";

interface MenuItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  category: string;
  available: boolean;
  isVeg?: boolean;
  imageUrl?: string;
}

interface MenuResponse {
  data: MenuItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

interface MenuFormState {
  name: string;
  description: string;
  price: string;
  category: string;
  available: boolean;
  isVeg: boolean;
  image: File | null;
}

type AvailabilityFilter = "all" | "available" | "unavailable";

const PAGE_SIZE = 12;
const inputClassName =
  "mt-[7px] h-[42px] w-full rounded-[4px] border border-solid border-[#e0e1d8] bg-white px-[12px] text-[12px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-[#989b93] focus:border-[#8aa18b] focus:shadow-[0_0_0_3px_rgba(49,93,66,0.08)]";

function createEmptyForm(): MenuFormState {
  return {
    name: "",
    description: "",
    price: "",
    category: "",
    available: true,
    isVeg: false,
    image: null,
  };
}

function createMenuFormData(form: MenuFormState) {
  const data = new FormData();
  data.append("name", form.name.trim());
  data.append("description", form.description.trim());
  data.append("price", form.price);
  data.append("category", form.category.trim());
  data.append("available", String(form.available));
  data.append("isVeg", String(form.isVeg));
  if (form.image) data.append("image", form.image);
  return data;
}

function formatPrice(price: number) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(price);
}

export default function AdminMenuPage() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [availability, setAvailability] =
    useState<AvailabilityFilter>("all");
  const [page, setPage] = useState(1);
  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [form, setForm] = useState<MenuFormState>(createEmptyForm);
  const [successMessage, setSuccessMessage] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const formOpen = searchParams.get("action") === "add" || Boolean(editingItem);

  useEffect(() => {
    const timeout = window.setTimeout(
      () => setDebouncedSearch(search.trim()),
      300,
    );
    return () => window.clearTimeout(timeout);
  }, [search]);

  const categoriesQuery = useQuery({
    queryKey: ["admin-menu-categories"],
    queryFn: () => apiClient<MenuResponse>("/menu?page=1&limit=100"),
  });

  const menuQuery = useQuery({
    queryKey: ["admin-menu", debouncedSearch, category, availability, page],
    queryFn: () => {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(PAGE_SIZE),
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (category) params.set("category", category);
      if (availability !== "all") {
        params.set("available", String(availability === "available"));
      }
      return apiClient<MenuResponse>(`/menu?${params.toString()}`);
    },
    placeholderData: (previousData) => previousData,
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      apiClient<MenuItem>(
        editingItem ? `/menu/${editingItem._id}` : "/menu",
        {
          method: editingItem ? "PATCH" : "POST",
          body: createMenuFormData(form),
        },
      ),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-menu"] }),
        queryClient.invalidateQueries({
          queryKey: ["admin-menu-categories"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-dashboard", "active-menu"],
        }),
      ]);
      setSuccessMessage(
        editingItem ? "Menu item updated." : "Menu item added.",
      );
      closeForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiClient<MenuItem>(`/menu/${id}`, { method: "DELETE" }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-menu"] }),
        queryClient.invalidateQueries({
          queryKey: ["admin-menu-categories"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["admin-dashboard", "active-menu"],
        }),
      ]);
      setSuccessMessage("Menu item deleted.");
    },
  });

  const availabilityMutation = useMutation({
    mutationFn: ({ item, available }: { item: MenuItem; available: boolean }) =>
      apiClient<MenuItem>(`/menu/${item._id}`, {
        method: "PATCH",
        body: JSON.stringify({ available }),
      }),
    onSuccess: async (_updatedItem, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-menu"] }),
        queryClient.invalidateQueries({
          queryKey: ["admin-dashboard", "active-menu"],
        }),
      ]);
      setSuccessMessage(
        variables.available ? "Menu item is now available." : "Menu item is now unavailable.",
      );
    },
  });

  const items = menuQuery.data?.data || [];
  const pagination = menuQuery.data?.pagination;
  const categories = Array.from(
    new Set((categoriesQuery.data?.data || []).map((item) => item.category)),
  ).sort((first, second) => first.localeCompare(second));
  const mutationError =
    saveMutation.error ||
    deleteMutation.error ||
    availabilityMutation.error;

  useEffect(() => {
    if (
      pagination &&
      pagination.totalPages > 0 &&
      page > pagination.totalPages
    ) {
      setPage(pagination.totalPages);
    }
  }, [page, pagination]);

  function openAddForm() {
    setEditingItem(null);
    setForm(createEmptyForm());
    setSuccessMessage("");
    setSearchParams({ action: "add" });
  }

  function openEditForm(item: MenuItem) {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description || "",
      price: String(item.price),
      category: item.category,
      available: item.available,
      isVeg: Boolean(item.isVeg),
      image: null,
    });
    setSuccessMessage("");
    setSearchParams({});
  }

  function closeForm() {
    setEditingItem(null);
    setForm(createEmptyForm());
    setSearchParams({});
    saveMutation.reset();
  }

  function submitForm(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSuccessMessage("");
    saveMutation.mutate();
  }

  function confirmDelete(item: MenuItem) {
    if (window.confirm(`Delete "${item.name}"? This cannot be undone.`)) {
      setSuccessMessage("");
      deleteMutation.mutate(item._id);
    }
  }

  function updateSearch(value: string) {
    setSearch(value);
    setPage(1);
  }

  return (
    <main className="min-h-[calc(100vh-66px)] bg-[#f4f2e9] px-[18px] py-[34px] sm:min-h-[calc(100vh-78px)] sm:px-[32px] sm:py-[48px]">
      <div className="mx-auto max-w-[1200px]">
        <div className="flex flex-col gap-[18px] sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="m-0 text-[10px] font-bold tracking-[1.6px] text-green">
              ADMINISTRATION
            </p>
            <h1 className="mt-[9px] mb-[5px] font-serif text-[clamp(32px,6vw,43px)] font-medium leading-[1.1] tracking-[-1.7px]">
              Manage menu
            </h1>
            <p className="m-0 text-[12px] leading-[1.6] text-[#696d64]">
              Add dishes, update prices, and manage availability.
            </p>
          </div>
          <button
            className="inline-flex min-h-[42px] items-center justify-center gap-[8px] rounded-[3px] border border-solid border-green bg-green px-[15px] py-[10px] text-[11px] font-semibold text-white transition-colors hover:border-green-dark hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
            type="button"
            onClick={openAddForm}
          >
            <span className="text-[16px] leading-none" aria-hidden="true">+</span>
            Add Menu Item
          </button>
        </div>

        {successMessage && (
          <p className="mt-[20px] mb-0 rounded-[4px] border border-solid border-[#d6e2cb] bg-[#f3f7ed] px-[14px] py-[11px] text-[12px] text-[#315d42]" role="status">
            {successMessage}
          </p>
        )}
        {mutationError && (
          <p className="mt-[20px] mb-0 rounded-[4px] border border-solid border-[#e6cfc6] bg-[#fff9f6] px-[14px] py-[11px] text-[12px] text-[#9a5948]" role="alert">
            {mutationError.message}
          </p>
        )}

        {formOpen && (
          <section className="mt-[24px] rounded-[5px] border border-solid border-[#eae9e2] bg-white p-[18px] shadow-[0_8px_24px_rgba(33,43,31,0.05)] sm:p-[25px]" aria-labelledby="menu-form-title">
            <div className="flex items-start justify-between gap-[16px]">
              <div>
                <h2 className="m-0 font-serif text-[23px] font-medium" id="menu-form-title">
                  {editingItem ? "Edit menu item" : "Add a menu item"}
                </h2>
                <p className="mt-[5px] mb-0 text-[11px] text-[#777b72]">
                  Fields marked with * are required.
                </p>
              </div>
              <button
                className="inline-grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full border-0 bg-[#f0f1ec] text-[18px] text-[#62685f] hover:bg-[#e6e8df] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
                type="button"
                aria-label="Close menu item form"
                onClick={closeForm}
              >
                ×
              </button>
            </div>

            <form className="mt-[20px] grid grid-cols-1 gap-[15px] sm:grid-cols-2" onSubmit={submitForm}>
              <label className="text-[11px] font-semibold text-[#62685d]">
                Name *
                <input
                  className={inputClassName}
                  type="text"
                  maxLength={80}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.currentTarget.value })
                  }
                  required
                />
              </label>
              <label className="text-[11px] font-semibold text-[#62685d]">
                Category *
                <input
                  className={inputClassName}
                  type="text"
                  maxLength={80}
                  list="menu-category-options"
                  value={form.category}
                  onChange={(event) =>
                    setForm({ ...form, category: event.currentTarget.value })
                  }
                  required
                />
                <datalist id="menu-category-options">
                  {categories.map((itemCategory) => (
                    <option key={itemCategory} value={itemCategory} />
                  ))}
                </datalist>
              </label>
              <label className="text-[11px] font-semibold text-[#62685d]">
                Price (₹) *
                <input
                  className={inputClassName}
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.price}
                  onChange={(event) =>
                    setForm({ ...form, price: event.currentTarget.value })
                  }
                  required
                />
              </label>
              <label className="text-[11px] font-semibold text-[#62685d]">
                Image
                <input
                  className={`${inputClassName} h-auto min-h-[42px] py-[9px]`}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) =>
                    setForm({
                      ...form,
                      image: event.currentTarget.files?.[0] || null,
                    })
                  }
                />
                <span className="mt-[5px] block font-normal text-[#8a8e83]">
                  JPEG, PNG, or WebP; maximum 5 MB.
                </span>
              </label>
              <label className="text-[11px] font-semibold text-[#62685d] sm:col-span-2">
                Description
                <textarea
                  className="mt-[7px] min-h-[85px] w-full resize-y rounded-[4px] border border-solid border-[#e0e1d8] bg-white px-[12px] py-[10px] text-[12px] text-ink outline-none transition-[border-color,box-shadow] placeholder:text-[#989b93] focus:border-[#8aa18b] focus:shadow-[0_0_0_3px_rgba(49,93,66,0.08)]"
                  maxLength={300}
                  value={form.description}
                  onChange={(event) =>
                    setForm({ ...form, description: event.currentTarget.value })
                  }
                />
              </label>
              <div className="flex flex-wrap gap-x-[22px] gap-y-[10px] sm:col-span-2">
                <label className="inline-flex items-center gap-[8px] text-[11px] font-medium text-[#62685d]">
                  <input
                    className="accent-green"
                    type="checkbox"
                    checked={form.available}
                    onChange={(event) =>
                      setForm({ ...form, available: event.currentTarget.checked })
                    }
                  />
                  Available to order
                </label>
                <label className="inline-flex items-center gap-[8px] text-[11px] font-medium text-[#62685d]">
                  <input
                    className="accent-green"
                    type="checkbox"
                    checked={form.isVeg}
                    onChange={(event) =>
                      setForm({ ...form, isVeg: event.currentTarget.checked })
                    }
                  />
                  Vegetarian
                </label>
              </div>
              <div className="flex flex-wrap gap-[10px] sm:col-span-2">
                <button
                  className="min-h-[40px] rounded-[3px] border border-solid border-green bg-green px-[15px] py-[9px] text-[11px] font-semibold text-white hover:border-green-dark hover:bg-green-dark disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                  type="submit"
                  disabled={saveMutation.isPending}
                >
                  {saveMutation.isPending
                    ? "Saving..."
                    : editingItem
                      ? "Save changes"
                      : "Add menu item"}
                </button>
                <button
                  className="min-h-[40px] rounded-[3px] border border-solid border-[#d7d9cf] bg-white px-[15px] py-[9px] text-[11px] font-semibold text-ink hover:bg-[#f4f5ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] focus-visible:ring-offset-2"
                  type="button"
                  onClick={closeForm}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        <section className="mt-[25px] rounded-[5px] border border-solid border-[#eae9e2] bg-white p-[15px] sm:p-[18px]" aria-label="Filter menu items">
          <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-[minmax(220px,1fr)_minmax(160px,220px)_minmax(160px,220px)]">
            <label className="text-[10px] font-semibold text-[#62685d]">
              Search by name
              <input
                className={inputClassName}
                type="search"
                placeholder="Search dishes..."
                value={search}
                onChange={(event) => updateSearch(event.currentTarget.value)}
              />
            </label>
            <label className="text-[10px] font-semibold text-[#62685d]">
              Category
              <select
                className={inputClassName}
                value={category}
                onChange={(event) => {
                  setCategory(event.currentTarget.value);
                  setPage(1);
                }}
              >
                <option value="">All categories</option>
                {categories.map((itemCategory) => (
                  <option key={itemCategory} value={itemCategory}>
                    {itemCategory}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-[10px] font-semibold text-[#62685d]">
              Availability
              <select
                className={inputClassName}
                value={availability}
                onChange={(event) => {
                  setAvailability(event.currentTarget.value as AvailabilityFilter);
                  setPage(1);
                }}
              >
                <option value="all">All items</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </label>
          </div>
        </section>

        {categoriesQuery.isError && (
          <p className="mt-[16px] mb-0 rounded-[4px] border border-solid border-[#ead9ab] bg-[#fff9e9] px-[14px] py-[11px] text-[12px] text-[#6b5522]" role="status">
            Categories could not be loaded. You can still search and browse menu items.
          </p>
        )}

        {menuQuery.isError ? (
          <div className="mt-[20px] rounded-[5px] border border-solid border-[#e6cfc6] bg-[#fff9f6] p-[22px]" role="alert">
            <p className="m-0 text-[12px] text-[#9a5948]">{menuQuery.error.message}</p>
            <button
              className="mt-[12px] rounded-[3px] border border-solid border-green bg-green px-[13px] py-[8px] text-[11px] font-semibold text-white hover:bg-green-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
              type="button"
              onClick={() => void menuQuery.refetch()}
            >
              Try again
            </button>
          </div>
        ) : menuQuery.isPending ? (
          <p className="mt-[20px] text-[12px] text-[#777b72]" role="status">
            Loading menu items...
          </p>
        ) : items.length === 0 ? (
          <div className="mt-[20px] rounded-[5px] border border-dashed border-[#dfe1d7] bg-[#f8f8f3] px-[20px] py-[42px] text-center">
            <h2 className="m-0 font-serif text-[22px] font-medium">
              No menu items found.
            </h2>
            <p className="mt-[8px] mb-0 text-[12px] text-[#777b72]">
              Adjust your filters or add a new item to the menu.
            </p>
            <button
              className="mt-[16px] rounded-[3px] border border-solid border-green bg-transparent px-[14px] py-[9px] text-[11px] font-semibold text-green hover:bg-[#eef1e7] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
              type="button"
              onClick={openAddForm}
            >
              Add Menu Item
            </button>
          </div>
        ) : (
          <>
            <div className="mt-[18px] grid grid-cols-1 gap-[13px] md:grid-cols-2">
              {items.map((item) => (
                <article
                  className="flex min-w-0 gap-[13px] rounded-[5px] border border-solid border-[#eae9e2] bg-white p-[12px]"
                  key={item._id}
                >
                  <div className="grid h-[100px] w-[100px] shrink-0 place-items-center overflow-hidden rounded-[4px] bg-[#e6e8dc] text-[10px] text-[#777b72]">
                    {item.imageUrl ? (
                      <img
                        className="h-full w-full object-cover"
                        src={item.imageUrl}
                        alt={item.name}
                        loading="lazy"
                      />
                    ) : (
                      "No image"
                    )}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex flex-wrap items-start justify-between gap-x-[12px] gap-y-[4px]">
                      <div className="min-w-0">
                        <h2 className="m-0 truncate font-serif text-[17px] font-medium">
                          {item.name}
                        </h2>
                        <p className="mt-[3px] mb-0 text-[10px] text-[#777b72]">
                          {item.category}{item.isVeg ? " · Vegetarian" : ""}
                        </p>
                      </div>
                      <span className="shrink-0 text-[12px] font-bold text-green">
                        {formatPrice(item.price)}
                      </span>
                    </div>
                    <p className="mt-[7px] mb-[10px] line-clamp-2 text-[10px] leading-[1.5] text-[#777b72]">
                      {item.description || "No description provided."}
                    </p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-[8px] border-t border-solid border-[#efeee9] pt-[9px]">
                      <span className={`text-[10px] font-semibold ${item.available ? "text-[#4d754d]" : "text-[#9b695b]"}`}>
                        {item.available ? "Available" : "Unavailable"}
                      </span>
                      <div className="flex flex-wrap gap-[7px]">
                        <button
                          className="rounded-[3px] border border-solid border-[#d7d9cf] bg-white px-[9px] py-[6px] text-[10px] font-medium text-ink hover:bg-[#f4f5ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
                          type="button"
                          onClick={() => openEditForm(item)}
                        >
                          Edit
                        </button>
                        <button
                          className="rounded-[3px] border border-solid border-[#d7d9cf] bg-white px-[9px] py-[6px] text-[10px] font-medium text-ink hover:bg-[#f4f5ef] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892] disabled:cursor-not-allowed disabled:opacity-60"
                          type="button"
                          disabled={availabilityMutation.isPending}
                          onClick={() =>
                            availabilityMutation.mutate({
                              item,
                              available: !item.available,
                            })
                          }
                        >
                          Mark {item.available ? "unavailable" : "available"}
                        </button>
                        <button
                          className="rounded-[3px] border border-solid border-[#ead9d3] bg-white px-[9px] py-[6px] text-[10px] font-medium text-[#9a5948] hover:bg-[#fff9f6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d6a89c] disabled:cursor-not-allowed disabled:opacity-60"
                          type="button"
                          disabled={deleteMutation.isPending}
                          onClick={() => confirmDelete(item)}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {pagination && pagination.totalPages > 1 && (
              <nav className="mt-[25px] flex items-center justify-center gap-[20px] text-[11px] text-[#777b72]" aria-label="Menu item pages">
                <button
                  className="rounded-[3px] border border-solid border-[#e1e2d9] bg-white px-[12px] py-[9px] text-green hover:border-[#8fa68f] hover:bg-[#f5f7f1] disabled:cursor-not-allowed disabled:text-[#afb1a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
                  type="button"
                  onClick={() => setPage((current) => current - 1)}
                  disabled={page <= 1 || menuQuery.isFetching}
                >
                  Previous
                </button>
                <span>Page {pagination.page} of {pagination.totalPages}</span>
                <button
                  className="rounded-[3px] border border-solid border-[#e1e2d9] bg-white px-[12px] py-[9px] text-green hover:border-[#8fa68f] hover:bg-[#f5f7f1] disabled:cursor-not-allowed disabled:text-[#afb1a9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#a4b892]"
                  type="button"
                  onClick={() => setPage((current) => current + 1)}
                  disabled={page >= pagination.totalPages || menuQuery.isFetching}
                >
                  Next
                </button>
              </nav>
            )}
          </>
        )}

        <p className="mt-[15px] mb-0 text-right text-[10px] text-[#85887f]" aria-live="polite">
          {pagination?.total ?? 0} {pagination?.total === 1 ? "item" : "items"}
        </p>
      </div>
    </main>
  );
}
