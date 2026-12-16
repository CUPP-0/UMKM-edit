import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../middlewares/auth.middleware.js';

const router = Router();
router.use(requireAuth);

router.get('/history', async (req, res) => {
  const { rows } = await query(
    `SELECT v.business_id AS id, b.name, b.category, b.photo_url, b.address,
       v.last_visited, v.visit_count
     FROM consumer_business_visits v
     JOIN businesses b ON b.id = v.business_id
     WHERE v.user_id = $1 AND b.status = 'approved' AND NOT b.suspended AND NOT b.auto_hidden
     ORDER BY v.last_visited DESC LIMIT 100`,
    [req.user.id]
  );
  res.json(rows);
});

router.get('/reviews', async (req, res) => {
  const { rows } = await query(
    `SELECT r.id, r.business_id, r.rating, r.comment, r.created_at,
       b.name AS business_name, b.photo_url
     FROM reviews r JOIN businesses b ON b.id = r.business_id
     WHERE r.user_id = $1 AND r.moderation_status = 'published'
     ORDER BY r.created_at DESC LIMIT 100`,
    [req.user.id]
  );
  res.json(rows);
});

router.get('/notifications', async (req, res) => {
  const { rows } = await query(
    `SELECT b.id AS business_id, b.name, b.photo_url, b.address, b.promo, b.promo_until,
       b.updated_at,
       CASE WHEN b.promo IS NOT NULL AND (b.promo_until IS NULL OR b.promo_until > NOW())
         THEN 'promo' ELSE 'update' END AS type
     FROM favorites f JOIN businesses b ON b.id = f.business_id
     WHERE f.user_id = $1 AND b.status = 'approved' AND NOT b.suspended AND NOT b.auto_hidden
       AND ((b.promo IS NOT NULL AND (b.promo_until IS NULL OR b.promo_until > NOW()))
         OR b.updated_at >= NOW() - INTERVAL '30 days')
     ORDER BY b.updated_at DESC, b.id DESC LIMIT 50`,
    [req.user.id]
  );
  res.json(rows);
});

export default router;
