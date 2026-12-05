<script lang="ts">
    import type { InventoryProduct } from "../lib/api";

    let { product }: { product: InventoryProduct } = $props();
    let status = $derived.by(() => {
        if (product.stock <= 0) {
            return { label: "Out of stock", badgeClass: "badge-refunded" };
        }
        if (product.stock <= 5) {
            return { label: "Low stock", badgeClass: "badge-pending" };
        }
        return { label: "In stock", badgeClass: "badge-paid" };
    });
</script>

<tr>
    <td>{product.id}</td>
    <td style="font-weight: 700;">{product.name}</td>
    <td>{product.platform}</td>
    <td>
        Php {product.price.toLocaleString("en-PH", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
        })}
    </td>
    <td>
        <span class={"badge " + status.badgeClass}>{status.label}</span>
        <div class="stock-sub">{product.stock} units</div>
    </td>
</tr>
