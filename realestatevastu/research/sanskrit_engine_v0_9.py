"""REF001-B007: text-cross-checked chart orientation and conservative Sanskrit rule metadata.
Requires spatial_engine_v0_8.py. No empirical outcomes or final scoring weights.
"""
from fractions import Fraction
import math
import unittest
from spatial_engine_v0_8 import cell

SOURCE = 'REF-001 PDF 619, 623–624, 667'
LINE_MEASURE_RATIOS = {'nadi': Fraction(1,16), 'mahavamsa': Fraction(1,5)}

def chart_cell(row,col):
    """Source chart only, not an actual property. Label is not an exclusive area claim."""
    data=cell(row,col)
    data.update(orientation='text-cross-checked north-up: REF-001 PDF 564 + 619',
                chart_x_east=col-5, chart_y_north=5-row,
                property_bearing=None, score=None)
    return data

def sensitive_kind(*,intersection=None,cell_center=None):
    """Only classify already-verified geometry; no generation of unverified coordinates."""
    if any(x is not None and type(x) is not bool for x in (intersection,cell_center)):
        raise ValueError('flags must be bool or None')
    if intersection is True and cell_center is True: return 'overlap: source-specific review'
    if intersection is True: return 'marma intersection'
    if cell_center is True: return 'upamarma cell centre'
    if intersection is None or cell_center is None: return 'unknown'
    return 'neither identified'

def traditional_line_measure(kind,pada_size,*,unit_verified=False,geometry_verified=False):
    """Ratio only after unit and geometric meaning independently checked. Not a setback."""
    if kind not in LINE_MEASURE_RATIOS: raise ValueError('unknown line class')
    if not isinstance(pada_size,(int,float)) or isinstance(pada_size,bool) or not math.isfinite(pada_size) or pada_size<=0: raise ValueError('positive finite size required')
    if not (unit_verified and geometry_verified): return None
    return float(LINE_MEASURE_RATIOS[kind])*pada_size

def refill_classification(observation,*,method_matches=False):
    """Mayamata historical classification; not engineering or scoring."""
    if observation not in ('surplus','equal','shortage','unknown'): raise ValueError('invalid observation')
    if not method_matches or observation=='unknown': return 'unknown'
    return {'surplus':'traditionally superior','equal':'traditionally middling','shortage':'traditionally inferior'}[observation]

class Tests(unittest.TestCase):
    def test_ne(self): self.assertIn('Agni',chart_cell(1,9)['label']);self.assertEqual((chart_cell(1,9)['chart_x_east'],chart_cell(1,9)['chart_y_north']),(4,4))
    def test_south(self): self.assertEqual(chart_cell(7,5)['label'],'Vivasvan'); self.assertLess(chart_cell(7,5)['chart_y_north'],0)
    def test_east_sequence(self): self.assertEqual([chart_cell(r,9)['label'] for r in (2,3,4)],['Parjanya','Jayanta','Indra'])
    def test_no_property_bearing(self): self.assertIsNone(chart_cell(1,9)['property_bearing'])
    def test_unresolved_corner(self): self.assertIsNone(chart_cell(2,2)['label']);self.assertIsNone(chart_cell(2,2)['score'])
    def test_intersection(self): self.assertEqual(sensitive_kind(intersection=True,cell_center=False),'marma intersection')
    def test_center(self): self.assertEqual(sensitive_kind(intersection=False,cell_center=True),'upamarma cell centre')
    def test_overlap(self): self.assertIn('overlap',sensitive_kind(intersection=True,cell_center=True))
    def test_unknown(self): self.assertEqual(sensitive_kind(intersection=False),'unknown')
    def test_neither(self): self.assertEqual(sensitive_kind(intersection=False,cell_center=False),'neither identified')
    def test_ratios(self): self.assertEqual(LINE_MEASURE_RATIOS,{'nadi':Fraction(1,16),'mahavamsa':Fraction(1,5)})
    def test_block_ratio(self): self.assertIsNone(traditional_line_measure('nadi',16,unit_verified=True))
    def test_verified_ratio(self): self.assertEqual(traditional_line_measure('nadi',16,unit_verified=True,geometry_verified=True),1)
    def test_refill(self): self.assertEqual(refill_classification('surplus',method_matches=True),'traditionally superior');self.assertEqual(refill_classification('equal',method_matches=True),'traditionally middling');self.assertEqual(refill_classification('shortage',method_matches=True),'traditionally inferior')
    def test_refill_unknown(self): self.assertEqual(refill_classification('surplus'),'unknown')
    def test_bad_inputs(self):
        with self.assertRaises(ValueError): sensitive_kind(intersection='yes')
        with self.assertRaises(ValueError): traditional_line_measure('nadi',float('nan'))
        with self.assertRaises(ValueError): refill_classification('bad')
if __name__=='__main__': unittest.main()
