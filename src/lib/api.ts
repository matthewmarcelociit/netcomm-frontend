export interface InventoryProduct {
    id: number;
    name: string;
    platform: string;
    stock: number;
    price: number;
}

interface InventoryRecord {
    Prod_id: number | string;
    Prod_name: string;
    Platform: string | null;
    Stock_no: number | string;
    U_price: number | string;
}

const apiBaseUrl = (
    import.meta.env.PUBLIC_API_URL || "http://192.168.0.102:6767/api"
).replace(/\/+$/, "");

function isInventoryRecord(value: unknown): value is InventoryRecord {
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
    if (!Array.isArray(data) || !data.every(isInventoryRecord)) {
        throw new Error("The inventory API returned an unexpected response.");
    }

    return data.map((record) => {
        const id = Number(record.Prod_id);
        const stock = Number(record.Stock_no);
        const price = Number(record.U_price);

        if (
            !Number.isInteger(id) ||
            !Number.isInteger(stock) ||
            !Number.isFinite(price)
        ) {
            throw new Error("The inventory API returned invalid product data.");
        }

        return {
            id,
            name: record.Prod_name,
            platform: record.Platform || "Unspecified",
            stock,
            price,
        };
    });
}
