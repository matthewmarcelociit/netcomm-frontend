<script lang="ts">
    import { onMount } from "svelte";
    import { fetchInventory, type InventoryProduct } from "../lib/api";

    interface CartItem {
        title: string;
        platform: string;
        price: number;
        qty: number;
        stock: number;
    }

    const cartKey = "gamestore-cart";
    let products: InventoryProduct[] = [];
    let loading = true;
    let inventoryError = "";
    let cartError = "";
    let searchTerm = "";
    let selectedPlatform = "All platforms";
    let cartCount = 0;
    $: platforms = [
        "All platforms",
        ...new Set(products.map((product) => product.platform)),
    ];
    $: filteredProducts = products.filter((product) => {
        const matchesPlatform =
            selectedPlatform === "All platforms" ||
            product.platform === selectedPlatform;
        const search = searchTerm.trim().toLocaleLowerCase();
        const matchesSearch =
            product.name.toLocaleLowerCase().includes(search) ||
            product.platform.toLocaleLowerCase().includes(search);
        return matchesPlatform && matchesSearch;
    });

    function readCart(): Record<string, CartItem> {
        const raw = localStorage.getItem(cartKey);
        if (!raw) return {};

        const parsed: unknown = JSON.parse(raw);
        if (
            typeof parsed !== "object" ||
            parsed === null ||
            Array.isArray(parsed)
        ) {
            throw new Error("The saved cart has an invalid format.");
        }
        return parsed as Record<string, CartItem>;
    }

    function refreshCartCount() {
        try {
            cartCount = Object.values(readCart()).reduce(
                (total, item) =>
                    total +
                    (Number.isInteger(item.qty) && item.qty > 0 ? item.qty : 0),
                0,
            );
            cartError = "";
        } catch (cause) {
            cartError =
                cause instanceof Error
                    ? cause.message
                    : "Unable to read the saved cart.";
        }
    }

    function addToCart(product: InventoryProduct) {
        try {
            const cart = readCart();
            const key = String(product.id);
            const currentQuantity = cart[key]?.qty ?? 0;
            if (currentQuantity >= product.stock) {
                cartError = "The cart already contains all available stock.";
                return;
            }

            cart[key] = {
                title: product.name,
                platform: product.platform,
                price: product.price,
                qty: currentQuantity + 1,
                stock: product.stock,
            };
            localStorage.setItem(cartKey, JSON.stringify(cart));
            refreshCartCount();
        } catch (cause) {
            cartError =
                cause instanceof Error
                    ? cause.message
                    : "Unable to save the cart in this browser.";
        }
    }

    onMount(() => {
        const updateCart = () => refreshCartCount();
        window.addEventListener("storage", updateCart);
        refreshCartCount();

        fetchInventory()
            .then((result) => {
                products = result;
            })
            .catch((cause: unknown) => {
                inventoryError =
                    cause instanceof Error
                        ? cause.message
                        : "Unable to load inventory.";
            })
            .finally(() => {
                loading = false;
            });

        return () => window.removeEventListener("storage", updateCart);
    });
</script>

<div class="page-header">
    <div class="page-title">
        <h1>Game Catalog</h1>
        <p>Products and availability from the connected server.</p>
    </div>
    <div class="catalog-actions">
        <div class="search-box">
            <i class="ph ph-magnifying-glass"></i>
            <input
                type="search"
                class="input-control"
                placeholder="Search by title or console..."
                aria-label="Search products"
                bind:value={searchTerm}
            />
        </div>
        <a href="/checkout" class="btn btn-primary">
            <i class="ph ph-shopping-cart"></i> Cart ({cartCount})
        </a>
    </div>
</div>

{#if cartError}
    <p class="catalog-message" role="alert">{cartError}</p>
{/if}

<nav class="console-tabs" aria-label="Filter by platform">
    {#each platforms as platform}
        <button
            type="button"
            class:active={selectedPlatform === platform}
            class="console-tab"
            aria-pressed={selectedPlatform === platform}
            onclick={() => (selectedPlatform = platform)}
        >
            {platform}
        </button>
    {/each}
</nav>

{#if loading}
    <p class="catalog-message" role="status">Loading products…</p>
{:else if inventoryError}
    <p class="catalog-message" role="alert">{inventoryError}</p>
{:else if filteredProducts.length === 0}
    <p class="catalog-message" role="status">No matching products found.</p>
{:else}
    <div class="catalog-grid">
        {#each filteredProducts as product (product.id)}
            <article class="card catalog-product-card">
                <div>
                    <h2>{product.name}</h2>
                    <p>{product.platform}</p>
                </div>
                <div class="catalog-product-footer">
                    <div>
                        <strong>
                            Php {product.price.toLocaleString("en-PH", {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                            })}
                        </strong>
                        <span>{product.stock} in stock</span>
                    </div>
                    <button
                        type="button"
                        class="btn btn-secondary"
                        disabled={product.stock <= 0}
                        onclick={() => addToCart(product)}
                    >
                        {product.stock > 0 ? "Add to cart" : "Out of stock"}
                    </button>
                </div>
            </article>
        {/each}
    </div>
{/if}

<p class="catalog-message">
    Cart choices are saved in this browser. Checkout creates a local receipt
    and does not record a sale or update server stock.
</p>

<style>
    .catalog-product-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 20px;
        min-height: 170px;
    }

    .catalog-product-card h2 {
        font-size: 18px;
        text-transform: capitalize;
    }

    .catalog-product-card p,
    .catalog-product-footer span {
        color: var(--text-muted);
        font-size: 13px;
    }

    .catalog-product-footer {
        display: flex;
        align-items: end;
        justify-content: space-between;
        gap: 12px;
    }

    .catalog-product-footer > div {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .catalog-message {
        margin: 12px 0;
        color: var(--text-muted);
        font-size: 14px;
    }
</style>
