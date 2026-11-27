import { NextRequest, NextResponse } from "next/server";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    return NextResponse.json({ success: true, message: `Route works for id ${id}` });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const productId = Number(id);
    if (!productId || isNaN(productId)) {
      return NextResponse.json({ success: false, message: "Invalid product ID" }, { status: 400 });
    }

    const body = await request.json();
    const { name, categoryId, sku, price, compareAtPrice, description, imageUrls, stock } = body;

    // Build SQL statements safely
    const escapeSql = (str: string) => (str ? str.replace(/'/g, "''") : "");
    const safeName = escapeSql(name || "");
    const safeSku = escapeSql(sku || "");
    const safeDesc = escapeSql(description || "");
    const catId = categoryId ? Number(categoryId) : 1;
    const numPrice = Number(price) || 0;
    const numCompareAtPrice = compareAtPrice ? Number(compareAtPrice) : "NULL";
    const numStock = stock !== undefined && stock !== null ? Math.max(0, Number(stock)) : null;
    const stockClause = numStock !== null ? `, available_stock = ${numStock}` : "";

    const sqlUpdates = [
      `UPDATE products SET name = '${safeName}', category_id = ${catId}, sku = '${safeSku}', price = ${numPrice}, compare_at_price = ${numCompareAtPrice}, description = '${safeDesc}'${stockClause}, updated_at = NOW() WHERE id = ${productId};`,
    ];

    if (Array.isArray(imageUrls)) {
      sqlUpdates.push(`DELETE FROM product_images WHERE product_id = ${productId};`);
      for (const url of imageUrls) {
        if (url && typeof url === "string" && url.trim().length > 0) {
          sqlUpdates.push(
            `INSERT INTO product_images (product_id, image_url) VALUES (${productId}, '${escapeSql(url.trim())}');`
          );
        }
      }
    }

    const fullSql = sqlUpdates.join("\n");

    // Execute via psql on PostgreSQL 17
    const psqlPath = "C:\\Program Files\\PostgreSQL\\17\\bin\\psql.exe";
    await execFileAsync(
      psqlPath,
      ["-h", "127.0.0.1", "-p", "5432", "-U", "postgres", "-d", "marketplace_product_db", "-c", fullSql],
      {
        env: { ...process.env, PGPASSWORD: "Jawa15155-A" },
      }
    );

    return NextResponse.json({
      success: true,
      message: "Product updated successfully",
      data: {
        id: productId,
        name,
        categoryId: catId,
        sku,
        price: numPrice,
        compareAtPrice: compareAtPrice ? Number(compareAtPrice) : undefined,
        description,
        imageUrls: imageUrls || [],
      },
    });
  } catch (error: any) {
    console.error("Failed to update product:", error);
    return NextResponse.json(
      { success: false, message: error.message || "Failed to update product" },
      { status: 500 }
    );
  }
}

