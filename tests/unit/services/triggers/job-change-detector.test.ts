import { describe, it, expect, beforeEach } from 'vitest';
import { JobChangeDetector } from '../../../../src/services/triggers/job-change-detector.js';
import type { ProfileSnapshot, JobChangeResult } from '../../../../src/services/triggers/types.js';

describe('JobChangeDetector', () => {
  let detector: JobChangeDetector;

  beforeEach(() => {
    detector = new JobChangeDetector();
  });

  const createSnapshot = (overrides: Partial<ProfileSnapshot> = {}): ProfileSnapshot => ({
    contactId: 'contact-1',
    linkedInId: 'linkedin-123',
    name: 'John Doe',
    company: 'TechCorp',
    jobTitle: 'Software Engineer',
    industry: 'Technology',
    location: 'Boston, MA',
    snapshotAt: new Date('2024-01-01'),
    ...overrides,
  });

  describe('detectChange', () => {
    it('should detect no change when profiles are identical', () => {
      const previous = createSnapshot();
      const current = createSnapshot({ snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(false);
      expect(result.changeType).toBeNull();
    });

    it('should detect company change', () => {
      const previous = createSnapshot({ company: 'OldCorp' });
      const current = createSnapshot({ company: 'NewCorp', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
      expect(result.changeType).toBe('company_change');
      expect(result.previousCompany).toBe('OldCorp');
      expect(result.currentCompany).toBe('NewCorp');
      expect(result.confidence).toBeGreaterThan(0.8);
    });

    it('should detect title change', () => {
      const previous = createSnapshot({ jobTitle: 'Software Developer' });
      const current = createSnapshot({ jobTitle: 'Backend Developer', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
      expect(result.changeType).toBe('title_change');
      expect(result.previousTitle).toBe('Software Developer');
      expect(result.currentTitle).toBe('Backend Developer');
    });

    it('should detect promotion (title change with seniority increase)', () => {
      const previous = createSnapshot({ jobTitle: 'Software Engineer' });
      const current = createSnapshot({ jobTitle: 'Senior Software Engineer', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
      expect(result.changeType).toBe('promotion');
      expect(result.confidence).toBeGreaterThan(0.7);
    });

    it('should detect new job (company and title change)', () => {
      const previous = createSnapshot({ company: 'OldCorp', jobTitle: 'Developer' });
      const current = createSnapshot({
        company: 'NewCorp',
        jobTitle: 'Engineering Manager',
        snapshotAt: new Date('2024-02-01'),
      });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
      expect(result.changeType).toBe('new_job');
      expect(result.confidence).toBeGreaterThan(0.9);
    });

    it('should handle null previous company (first job)', () => {
      const previous = createSnapshot({ company: null, jobTitle: null });
      const current = createSnapshot({ company: 'TechCorp', jobTitle: 'Engineer', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
      expect(result.changeType).toBe('new_job');
      expect(result.previousCompany).toBeNull();
      expect(result.currentCompany).toBe('TechCorp');
    });

    it('should handle null current company (left job)', () => {
      const previous = createSnapshot({ company: 'TechCorp', jobTitle: 'Engineer' });
      const current = createSnapshot({ company: null, jobTitle: null, snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
      expect(result.changeType).toBe('company_change');
      expect(result.confidence).toBeLessThan(0.8); // Lower confidence for leaving job
    });

    it('should ignore case differences in company names', () => {
      const previous = createSnapshot({ company: 'TechCorp Inc' });
      const current = createSnapshot({ company: 'TECHCORP INC', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(false);
    });

    it('should ignore minor company name variations', () => {
      const previous = createSnapshot({ company: 'Tech Corp' });
      const current = createSnapshot({ company: 'TechCorp', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(false);
    });

    it('should include detection timestamp', () => {
      const previous = createSnapshot({ company: 'OldCorp' });
      const current = createSnapshot({ company: 'NewCorp', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.detectedAt).toBeInstanceOf(Date);
    });

    it('should detect industry change', () => {
      const previous = createSnapshot({ industry: 'Technology' });
      const current = createSnapshot({ industry: 'Healthcare', snapshotAt: new Date('2024-02-01') });

      const result = detector.detectChange(previous, current);

      expect(result.hasChange).toBe(true);
    });
  });

  describe('isPromotion', () => {
    it('should detect junior to senior promotion', () => {
      expect(detector.isPromotion('Junior Developer', 'Senior Developer')).toBe(true);
      expect(detector.isPromotion('Associate', 'Senior Associate')).toBe(true);
    });

    it('should detect IC to manager promotion', () => {
      expect(detector.isPromotion('Software Engineer', 'Engineering Manager')).toBe(true);
      expect(detector.isPromotion('Developer', 'Tech Lead')).toBe(true);
    });

    it('should detect level promotions', () => {
      expect(detector.isPromotion('Engineer I', 'Engineer II')).toBe(true);
      expect(detector.isPromotion('Level 3', 'Level 4')).toBe(true);
    });

    it('should not detect lateral moves as promotions', () => {
      expect(detector.isPromotion('Software Engineer', 'Product Manager')).toBe(false);
      expect(detector.isPromotion('Developer', 'Designer')).toBe(false);
    });

    it('should handle null titles', () => {
      expect(detector.isPromotion(null, 'Senior Developer')).toBe(false);
      expect(detector.isPromotion('Developer', null)).toBe(false);
    });
  });

  describe('normalizeCompanyName', () => {
    it('should lowercase and trim', () => {
      expect(detector.normalizeCompanyName('  TechCorp  ')).toBe('techcorp');
    });

    it('should remove common suffixes', () => {
      expect(detector.normalizeCompanyName('TechCorp Inc')).toBe('techcorp');
      expect(detector.normalizeCompanyName('TechCorp LLC')).toBe('techcorp');
      expect(detector.normalizeCompanyName('TechCorp Ltd')).toBe('techcorp');
      expect(detector.normalizeCompanyName('Acme Corporation')).toBe('acme');
    });

    it('should remove punctuation', () => {
      expect(detector.normalizeCompanyName('Tech-Corp')).toBe('techcorp');
      expect(detector.normalizeCompanyName("O'Reilly")).toBe('oreilly');
    });

    it('should handle null', () => {
      expect(detector.normalizeCompanyName(null)).toBe('');
    });
  });

  describe('detectChanges (batch)', () => {
    it('should process multiple snapshot pairs', () => {
      const pairs: Array<{ previous: ProfileSnapshot; current: ProfileSnapshot }> = [
        {
          previous: createSnapshot({ contactId: '1', company: 'OldCorp' }),
          current: createSnapshot({ contactId: '1', company: 'NewCorp' }),
        },
        {
          previous: createSnapshot({ contactId: '2', company: 'TechCorp' }),
          current: createSnapshot({ contactId: '2', company: 'TechCorp' }),
        },
        {
          previous: createSnapshot({ contactId: '3', jobTitle: 'Engineer' }),
          current: createSnapshot({ contactId: '3', jobTitle: 'Senior Engineer' }),
        },
      ];

      const results = detector.detectChanges(pairs);

      expect(results).toHaveLength(3);
      expect(results.filter((r) => r.hasChange)).toHaveLength(2);
    });

    it('should filter by minimum confidence', () => {
      const pairs: Array<{ previous: ProfileSnapshot; current: ProfileSnapshot }> = [
        {
          previous: createSnapshot({ contactId: '1', company: 'OldCorp' }),
          current: createSnapshot({ contactId: '1', company: 'NewCorp' }),
        },
        {
          previous: createSnapshot({ contactId: '2', company: 'Corp' }),
          current: createSnapshot({ contactId: '2', company: null }),
        },
      ];

      const results = detector.detectChanges(pairs, { minConfidence: 0.8 });
      const changesWithHighConfidence = results.filter((r) => r.hasChange && r.confidence >= 0.8);

      expect(changesWithHighConfidence.length).toBeGreaterThanOrEqual(1);
    });
  });
});
