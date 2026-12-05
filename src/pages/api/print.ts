import type { APIRoute } from "astro";
import { ThermalPrinter, PrinterTypes } from "node-thermal-printer";
import * as printerDriver from "@thiagoelg/node-printer";

export const prerender = false;

interface OrderItem {
  name: string;
  platform: string;
  price: string | number;
}

interface ReceiptPayload {
  name: string;
  items: OrderItem[];
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const data = (await request.json()) as ReceiptPayload;
    const { name, items } = data;

    const printer = new ThermalPrinter({
      type: PrinterTypes.EPSON,
      interface: "printer:PT-210U",
      driver: printerDriver,
      width: 32, // 58mm paper width for PT-210U
    });

    const isConnected = await printer.isPrinterConnected();
    if (!isConnected) {
      const available = printerDriver.getPrinters().map((p) => p.name);
      return new Response(
        JSON.stringify({
          success: false,
          error: `Printer "PT-210U" not found. Available printers: ${available.join(", ") || "None"}`,
        }),
        { status: 404, headers: { "Content-Type": "application/json" } },
      );
    }

    printer.alignCenter();
    printer.println("GLHF Game Store");
    printer.newLine();
    printer.println(name);
    printer.newLine();

    items.forEach((i: OrderItem) => {
      printer.println(i.name);
      printer.println(i.platform);
      printer.println(String(i.price)); // Ensure price is converted to string
      printer.newLine();
    });

    // Feed extra lines for manual tearing (PT-210U has no auto-cutter)
    printer.newLine();
    printer.newLine();
    printer.newLine();

    await printer.execute();

    return new Response(JSON.stringify({ success: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(
      JSON.stringify({ success: false, error: String(error) }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
};
