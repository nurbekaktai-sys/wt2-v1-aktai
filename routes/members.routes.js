import { Router } from 'express';
import { listMembers, getMemberById, createMember } from '../models/members.repo.js';

const router = Router();
const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

router.get('/', async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
    const offset = Math.max(Number(req.query.offset) || 0, 0);
    const members = await listMembers({ limit, offset });
    res.json({ data: members, limit, offset });
  } catch (err) {
    next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    if (!uuidRegex.test(req.params.id)) {
      return res.status(400).json({ error: 'Invalid member id format' });
    }
    const member = await getMemberById(req.params.id);
    if (!member) {
      return res.status(404).json({ error: 'Member not found' });
    }
    res.json({ data: member });
  } catch (err) {
    next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const { full_name, email, student_id } = req.body || {};
    if (!full_name || !email) {
      return res.status(400).json({ error: 'full_name and email are required' });
    }
    const member = await createMember({
      fullName: String(full_name).trim(),
      email: String(email).trim(),
      studentId: student_id ? String(student_id).trim() : null,
    });
    res.status(201).json({ data: member });
  } catch (err) {
    next(err);
  }
});

export default router;