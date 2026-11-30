"""Unweighted source-specific rule prototype. REF-001 PDF 738, printed 167.
Head-end direction is foot-to-head bearing category, not bedroom location.
No clinical, financial or causal forecast; no invented angular thresholds.
"""
from enum import Enum
class Result(str, Enum):
    PREFERRED = 'preferred_in_cited_passage'
    NOT_PREFERRED = 'not_preferred_in_cited_passage'
    UNKNOWN = 'unknown'
    NOT_APPLICABLE = 'not_applicable'
    SAFETY_HOLD = 'safety_hold'
DIRECTIONS = frozenset(('N','NE','E','SE','S','SW','W','NW'))
def bed_head_alignment(direction=None, *, direction_verified=False, residential_sleeping_space=True, safety_conflict=False):
    if safety_conflict: return Result.SAFETY_HOLD
    if not residential_sleeping_space: return Result.NOT_APPLICABLE
    if not direction_verified or not isinstance(direction,str): return Result.UNKNOWN
    d=direction.strip().upper()
    if d not in DIRECTIONS: return Result.UNKNOWN
    return Result.PREFERRED if d in ('S','W') else Result.NOT_PREFERRED

if __name__ == '__main__':
    import unittest
    class Test(unittest.TestCase):
        def test_south(self): self.assertEqual(bed_head_alignment('S',direction_verified=True),Result.PREFERRED)
        def test_west(self): self.assertEqual(bed_head_alignment('W',direction_verified=True),Result.PREFERRED)
        def test_north(self): self.assertEqual(bed_head_alignment('N',direction_verified=True),Result.NOT_PREFERRED)
        def test_other(self):
            for d in DIRECTIONS-{'S','W','N'}: self.assertEqual(bed_head_alignment(d,direction_verified=True),Result.NOT_PREFERRED)
        def test_unknown(self): self.assertEqual(bed_head_alignment(),Result.UNKNOWN)
        def test_unverified(self): self.assertEqual(bed_head_alignment('S'),Result.UNKNOWN)
        def test_invalid(self): self.assertEqual(bed_head_alignment('180',direction_verified=True),Result.UNKNOWN)
        def test_normalize(self): self.assertEqual(bed_head_alignment(' w ',direction_verified=True),Result.PREFERRED)
        def test_scope(self): self.assertEqual(bed_head_alignment('W',direction_verified=True,residential_sleeping_space=False),Result.NOT_APPLICABLE)
        def test_safety(self): self.assertEqual(bed_head_alignment('W',direction_verified=True,safety_conflict=True),Result.SAFETY_HOLD)
    unittest.main()
