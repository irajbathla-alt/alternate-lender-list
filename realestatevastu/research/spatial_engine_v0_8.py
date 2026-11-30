"""REF001-B006 geometry and layout enumeration. No prosperity weights or predictions."""
from collections import Counter
from math import comb
import unittest

TOP=('Roga (Paparaksasi)','Naga','Mukhya','Bhallata','Soma','Caraka','Aditi','Diti','Agni [Caraki]')
BOTTOM=('Pitrgana (Putana)','Mrga','Bhrngaraja','Gandharva','Yama','Grhaksata','Vitatha','Pusa','Anila (Vidari)')
LEFT=('Papayaksma','Sosa','Asura','Varuna','Puspadanta','Sugriva','Dauvarika')
RIGHT=('Parjanya','Jayanta','Indra','Ravi','Satya','Bhrsa','Nabha')
ANCHORS={(2,2):'Rudra',(3,3):'Yaksma',(2,8):'Apavasta',(3,7):'Apa',(7,3):'Jaya',(8,2):'Indra',(7,7):'Savita',(8,8):'Savitri'}
PROFILES={64:{'Brahma':4,'each_adjacent':2},81:{'Brahma':9,'each_adjacent':6},100:{'Brahma':16,'each_adjacent':8}}

def cell(row,col):
    """One-based coordinates of printed diagram, NOT verified compass orientation."""
    if type(row) is not int or type(col) is not int or not (1<=row<=9 and 1<=col<=9):
        raise ValueError('row and col must be integers 1–9')
    label=None
    if row==1: label=TOP[col-1]
    elif row==9: label=BOTTOM[col-1]
    elif col==1: label=LEFT[row-2]
    elif col==9: label=RIGHT[row-2]
    elif 4<=row<=6 and 4<=col<=6: label='Brahma'
    elif 2<=row<=3 and 4<=col<=6: label='Prthividhara'
    elif 7<=row<=8 and 4<=col<=6: label='Vivasvan'
    elif 4<=row<=6 and 2<=col<=3: label='Mitra'
    elif 4<=row<=6 and 7<=col<=8: label='Aryama'
    return {'id':f'R{row}C{col}','label':label,'label_anchor_only':ANCHORS.get((row,col)), 'allocation_status':'resolved' if label else 'pending_fractional_verification','orientation':'unverified','score':None}

def prastara(n):
    """Source order: first s/l position changes fastest. No mapping to compass."""
    if n not in (4,8): raise ValueError('Supported source tables have 4 or 8 positions')
    return [''.join('l' if k & (1<<i) else 's' for i in range(n)) for k in range(2**n)]

def counts(n):
    c=Counter(x.count('l') for x in prastara(n))
    return [c[i] for i in range(n+1)]

class Tests(unittest.TestCase):
    def test_cells(self): self.assertEqual(len({cell(r,c)['id'] for r in range(1,10) for c in range(1,10)}),81)
    def test_center(self): self.assertEqual(sum(cell(r,c)['label']=='Brahma' for r in range(1,10) for c in range(1,10)),9)
    def test_adjacent(self):
        for n in ('Prthividhara','Aryama','Vivasvan','Mitra'): self.assertEqual(sum(cell(r,c)['label']==n for r in range(1,10) for c in range(1,10)),6)
    def test_perimeter(self): self.assertEqual(sum(1 for r in range(1,10) for c in range(1,10) if r in (1,9) or c in (1,9)),32)
    def test_unresolved(self): self.assertEqual(sum(cell(r,c)['label'] is None for r in range(1,10) for c in range(1,10)),16)
    def test_anchors(self): self.assertEqual(len(ANCHORS),8); self.assertIsNone(cell(2,2)['label']); self.assertEqual(cell(2,2)['label_anchor_only'],'Rudra')
    def test_duplicate_name(self): self.assertNotEqual(cell(4,9)['id'],cell(8,2)['id'])
    def test_score(self): self.assertIsNone(cell(5,5)['score']); self.assertEqual(cell(5,5)['orientation'],'unverified')
    def test_four(self): self.assertEqual(len(set(prastara(4))),16); self.assertEqual(prastara(4)[:4],['ssss','lsss','slss','llss'])
    def test_eight(self): self.assertEqual(len(set(prastara(8))),256); self.assertEqual(prastara(8)[-1],'llllllll')
    def test_counts(self): self.assertEqual(counts(8),[1,8,28,56,70,56,28,8,1]); self.assertEqual(counts(4),[comb(4,i) for i in range(5)])
    def test_profiles(self): self.assertEqual([PROFILES[x]['Brahma'] for x in (64,81,100)],[4,9,16])
    def test_input(self):
        with self.assertRaises(ValueError): cell(0,1)
        with self.assertRaises(ValueError): prastara(5)

if __name__=='__main__': unittest.main()
