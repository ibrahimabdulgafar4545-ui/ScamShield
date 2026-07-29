import express from 'express';
import {
  createInvestigation,
  getInvestigations,
  getInvestigationById,
  updateInvestigation,
  deleteInvestigation,
  addEvidence,
  removeEvidence,
  analyzeInvestigation,
  escalateToCase,
  getInvestigationGraph,
  validatePhone,
  phoneLimiter,
} from '../controllers/investigationController.js';
import { investigateUrl } from '../controllers/urlController.js';
import { investigateEmail } from '../controllers/emailController.js';
import { investigateText } from '../controllers/textController.js';

const router = express.Router();

// Specific scan endpoints (MUST come before /:id routes)
router.post('/url', investigateUrl);
router.post('/email', investigateEmail);
router.post('/text', investigateText);
router.post('/phone', phoneLimiter, validatePhone);

router.post('/', createInvestigation);
router.get('/', getInvestigations);
router.get('/:id', getInvestigationById);
router.put('/:id', updateInvestigation);
router.delete('/:id', deleteInvestigation);
router.post('/:id/evidence', addEvidence);
router.delete('/:id/evidence/:evidenceId', removeEvidence);
router.post('/:id/analyze', analyzeInvestigation);
router.post('/:id/escalate', escalateToCase);
router.get('/:id/graph', getInvestigationGraph);

export default router;

