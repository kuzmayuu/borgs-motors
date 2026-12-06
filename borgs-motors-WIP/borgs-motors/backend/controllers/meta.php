<?php
// Public info: branches, featured brands, categories with part groups.

function meta_branches($m = null) {
    $rows = db()->query('SELECT id, name, address, phone, hours FROM branches ORDER BY sort_order, id')->fetchAll();
    json_out($rows);
}

function meta_brands($m = null) {
    $rows = db()->query(
        'SELECT DISTINCT b.id, b.name, b.sort_order FROM brands b
         JOIN products p ON p.brand_id = b.id AND p.featured = 1 AND p.active = 1
         WHERE b.featured = 1 ORDER BY b.sort_order, b.name'
    )->fetchAll();
    $out = array();
    foreach ($rows as $r) { $out[] = array('id' => (int)$r['id'], 'name' => $r['name']); }
    json_out($out);
}

function group_categories($rows) {
    $cats = array();
    foreach ($rows as $r) {
        $cid = (int)$r['id'];
        if (!isset($cats[$cid])) { $cats[$cid] = array('id' => $cid, 'name' => $r['name'], 'groups' => array()); }
        $cats[$cid]['groups'][] = array('id' => (int)$r['gid'], 'name' => $r['gname']);
    }
    return array_values($cats);
}

// Only categories / part groups that have at least one featured product
function meta_categories($m = null) {
    $rows = db()->query(
        'SELECT c.id, c.name, g.id AS gid, g.name AS gname FROM categories c
         JOIN part_groups g ON g.category_id = c.id
         WHERE EXISTS (SELECT 1 FROM products p WHERE p.part_group_id = g.id AND p.featured = 1 AND p.active = 1)
         ORDER BY c.sort_order, g.sort_order'
    )->fetchAll();
    json_out(group_categories($rows));
}

// Admin: every category and part group
function admin_categories($m = null) {
    auth_user(array('admin'));
    $rows = db()->query(
        'SELECT c.id, c.name, g.id AS gid, g.name AS gname FROM categories c
         JOIN part_groups g ON g.category_id = c.id ORDER BY c.sort_order, g.sort_order'
    )->fetchAll();
    json_out(group_categories($rows));
}
