<script lang="ts">
    import { onMount } from "svelte";
    import { fetchInventory, type InventoryProduct } from "../lib/api";
    import ProductsTableItem from "./ProductsTableItem.svelte";

    let products: InventoryProduct[] = [];
    let loading = true;
    let error = "";
    $: inStockCount = products.filter((product) => product.stock > 5).length;
    $: lowStockCount = products.filter(
        (product) => product.stock > 0 && product.stock <= 5,
    ).length;
    $: outOfStockCount = products.filter(
        (product) => product.stock === 0,
    ).length;
    $: platformCount = new Set(products.map((product) => product.platform))
        .size;

    onMount(async () => {
        try {
            products = await fetchInventory();
        } catch (cause) {
            error =
                cause instanceof Error
                    ? cause.message
                    : "Unable to load inventory.";
        } finally {
            loading = false;
        }
    });

    function exportProductsCSV() {
        const rows = [
            ["Product ID", "Product", "Platform", "Price", "Stock"],
            ...products.map((product) => [
                String(product.id),
                product.name,
                product.platform,
                String(product.price),
                String(product.stock),
            ]),
        ];
        const csv = rows
            .map((row) =>
                row
                    .map((value) => `"${value.replaceAll('"', '""')}"`)
                    .join(","),
            )
            .join("\n");
        const url = URL.createObjectURL(
            new Blob([csv], { type: "text/csv;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "inventory.csv";
        link.click();
        URL.revokeObjectURL(url);
    }
</script>

<div class="grid-4" style="margin-bottom: 20px;">
    <div class="card">
        <div class="metric-label">Total products</div>
        <div class="metric-value">{products.length}</div>
        <span style="font-size: 12px; color: var(--text-muted);">
            Across {platformCount} platforms
        </span>
    </div>
    <div class="card">
        <div class="metric-label">In stock</div>
        <div class="metric-value">{inStockCount}</div>
    </div>
    <div class="card card-purple">
        <div class="metric-label">Low stock</div>
        <div class="metric-value">{lowStockCount}</div>
    </div>
    <div class="card">
        <div class="metric-label">Out of stock</div>
        <div class="metric-value">{outOfStockCount}</div>
    </div>
</div>

<!-- Products Table Card -->
<div class="card">
    <div
        style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;"
    >
        <h3>
            All products{" "}
            <span class="badge badge-pending" style="margin-left: 8px;">
                {products.length}
            </span>
        </h3>
        <button
            type="button"
            class="btn btn-secondary"
            onclick={exportProductsCSV}
            disabled={products.length === 0}
        >
            <i class="ph ph-download-simple"></i> Export CSV
        </button>
    </div>
    <table id="productsTable">
        <thead>
            <tr>
                <th>ID</th>
                <th>Product</th>
                <th>Platform</th>
                <th>Price</th>
                <th>Stock</th>
            </tr>
        </thead>
        <tbody>
            {#if loading}
                <tr>
                    <td colspan="5" class="api-state">Loading inventory…</td>
                </tr>
            {:else if error}
                <tr>
                    <td colspan="5" class="api-state" role="alert">{error}</td>
                </tr>
            {:else if products.length === 0}
                <tr>
                    <td colspan="5" class="api-state">
                        No products were returned by the inventory API.
                    </td>
                </tr>
            {:else}
                {#each products as product (product.id)}
                    <ProductsTableItem {product} />
                {/each}
            {/if}
        </tbody>
    </table>
</div>

<style>
    .api-state {
        color: var(--text-muted);
        text-align: center;
    }
</style>
