export async function getMenu(db, slug) {
  const merchant = await db.prepare(
    'SELECT id, slug, name, tagline, logo_letter, logo_file_id, theme_color, hours, listed, whatsapp, socials, tpl, sty FROM merchants WHERE slug = ?'
  ).bind(slug).first();
  if (!merchant) return null;
  const { results } = await db.prepare(`
    SELECT c.id AS cat_id, c.name AS cat_name, c.sort AS cat_sort,
           i.id AS item_id, i.name AS item_name, i.description, i.price, i.available, i.sort AS item_sort, i.photo_file_id
    FROM categories c
    LEFT JOIN items i ON i.category_id = c.id AND i.merchant_id = c.merchant_id
    WHERE c.merchant_id = ?
    ORDER BY c.sort, i.sort
  `).bind(merchant.id).all();
  const categories = [];
  let current = null;
  for (const row of results) {
    if (!current || current.id !== row.cat_id) {
      current = { id: row.cat_id, name: row.cat_name, items: [] };
      categories.push(current);
    }
    if (row.item_id) {
      current.items.push({ id: row.item_id, name: row.item_name, description: row.description, price: row.price, available: row.available, has_photo: row.photo_file_id ? 1 : 0 });
    }
  }
  return { merchant, categories };
}
