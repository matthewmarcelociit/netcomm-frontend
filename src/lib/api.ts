export interface InventoryProduct {
    id: string;
    name: string;
    platform: string;
    stock: number;
    price: number;
}

interface LegacyInventoryRecord {
    Prod_id: number | string;
    Prod_name: string;
    Platform: string | null;
    Stock_no: number | string;
    U_price: number | string;
}

interface InventoryRecord {
    sku: string;
    name: string;
    platform: string | null;
    stock: number | string;
    price: number | string;
}

const apiBaseUrl = (
    import.meta.env.PUBLIC_API_URL || "http://192.168.0.102:6767/api"
).replace(/\/+$/, "");

function isInventoryRecord(value: unknown): value is InventoryRecord {
    if (typeof value !== "object" || value === null) return false;

    const record = value as Record<string, unknown>;
    return (
        typeof record.sku === "string" &&
        record.sku.length > 0 &&
        typeof record.name === "string" &&
        (typeof record.platform === "string" || record.platform === null) &&
        (typeof record.stock === "number" || typeof record.stock === "string") &&
        (typeof record.price === "number" || typeof record.price === "string")
    );
}

function isLegacyInventoryRecord(
    value: unknown,
): value is LegacyInventoryRecord {
    if (typeof value !== "object" || value === null) return false;

    const record = value as Record<string, unknown>;
    return (
        (typeof record.Prod_id === "number" ||
            typeof record.Prod_id === "string") &&
        typeof record.Prod_name === "string" &&
        (typeof record.Platform === "string" || record.Platform === null) &&
        (typeof record.Stock_no === "number" ||
            typeof record.Stock_no === "string") &&
        (typeof record.U_price === "number" ||
            typeof record.U_price === "string")
    );
}

export async function fetchInventory(): Promise<InventoryProduct[]> {
    const response = await fetch(`${apiBaseUrl}/inventory`);
    if (!response.ok) {
        throw new Error(`Inventory request failed (HTTP ${response.status}).`);
    }

    const data: unknown = await response.json();
    if (
        !Array.isArray(data) ||
        !data.every(
            (record) =>
                isInventoryRecord(record) || isLegacyInventoryRecord(record),
        )
    ) {
        throw new Error("The inventory API returned an unexpected response.");
    }

    return data.map((record) => {
        const isCurrentRecord = isInventoryRecord(record);
        const id = isCurrentRecord ? record.sku : String(record.Prod_id);
        const name = isCurrentRecord ? record.name : record.Prod_name;
        const platform = isCurrentRecord ? record.platform : record.Platform;
        const stock = Number(
            isCurrentRecord ? record.stock : record.Stock_no,
        );
        const price = Number(isCurrentRecord ? record.price : record.U_price);

        if (
            (!isCurrentRecord && !Number.isInteger(Number(record.Prod_id))) ||
            !Number.isInteger(stock) ||
            !Number.isFinite(price)
        ) {
            throw new Error("The inventory API returned invalid product data.");
        }

        return {
            id,
            name,
            platform: platform || "Unspecified",
            stock,
            price,
        };
    });
}
