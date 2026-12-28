import { Router } from 'express';

const router = Router();

router.get('/', (req, res) => {
    res.render('home', {
        title: 'Library & Book Loans',
        studentName: 'Nurbek Aktai',
        studentId: '252817',
        variant: 'Variant 1 — Library and Book Loans',
    });
});

router.get('/about', (req, res) => {
    res.render('about', {
        title: 'About',
        studentName: 'Nurbek Aktai',
        studentId: '252817',
        variant: 'Variant 1 — Library and Book Loans',
        domain: 'Library loan records, late fee calculator (50/200 KZT/day, 5,000 KZT cap), and Express 5 MVC CRUD.',
    });
});

export default router;