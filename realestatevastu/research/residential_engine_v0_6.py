"""Confidential source-specific residential prototype. No numerical score or risk prediction."""
from math import isfinite

def _finite(x):
    return isinstance(x, (int, float)) and not isinstance(x, bool) and isfinite(x)

def result(rule, status, source, **details):
    return dict(rule=rule, status=status, source=source, **details)

def gate(relationship=None, residential=None):
    src='REF-001 PDF 327 / printed 334, S.S. 39.11–17'
    if residential is False: return result('B04-13','not_applicable',src)
    if residential is not True: return result('B04-13','unknown',src)
    if not isinstance(relationship,str): return result('B04-13','unknown',src)
    states={'utsanga':'traditional_favourable','hinabahu':'traditional_adverse','purnabahu':'traditional_favourable','pratyaksaya':'traditional_adverse','conflicting':'conflicting'}
    return result('B04-13',states.get(relationship,'unknown'),src)

def vedha(relevant=None, distance=None, house_height=None, residential=None):
    src='REF-001 PDF 330 / printed 337'
    if residential is False or relevant is False: return result('B04-17','not_applicable',src)
    if residential is not True or relevant is not True or not _finite(distance) or not _finite(house_height) or distance<0 or house_height<=0: return result('B04-17','unknown',src)
    return result('B04-17','clear_under_distance_rule' if distance>=2*house_height else 'potential_vedha',src,ratio=distance/house_height)

def alinda_side(comparable=None, number=None, side=None):
    src='REF-001 PDF 343 / printed 350'
    if comparable is False: return result('B04-22-side','not_applicable',src)
    if comparable is not True or type(number) is not int or number<0: return result('B04-22-side','unknown',src)
    if number!=1: return result('B04-22-side','not_applicable',src)
    if not isinstance(side,str): return result('B04-22-side','unknown',src)
    status={'front':'traditional_favourable','right':'traditional_favourable','left':'traditional_adverse','rear':'traditional_adverse'}.get(side,'unknown')
    return result('B04-22-side',status,src)

def alinda_height(comparable=None, sala_height=None, alinda_height=None):
    # Use matched reference levels and component measurements; no assumption about which
    # modern roof/ceiling datum is the classical equivalent.
    src='REF-001 PDF 343 / printed 350'
    if comparable is False: return result('B04-22-height','not_applicable',src)
    if comparable is not True or not _finite(sala_height) or not _finite(alinda_height) or min(sala_height,alinda_height)<=0: return result('B04-22-height','unknown',src)
    return result('B04-22-height','traditional_adverse' if sala_height<alinda_height else 'specific_defect_not_triggered',src)

if __name__=='__main__':
    checks=[
        (gate('utsanga',True),'traditional_favourable'),(gate('purnabahu',True),'traditional_favourable'),
        (gate('hinabahu',True),'traditional_adverse'),(gate('pratyaksaya',True),'traditional_adverse'),
        (gate('south',True),'unknown'),(gate('conflicting',True),'conflicting'),(gate('utsanga',False),'not_applicable'),(gate('utsanga'),'unknown'),
        (vedha(True,18,9,True),'clear_under_distance_rule'),(vedha(True,17.99,9,True),'potential_vedha'),
        (vedha(True,0,9,True),'potential_vedha'),(vedha(True,10,0,True),'unknown'),(vedha(True,None,9,True),'unknown'),
        (vedha(False,residential=True),'not_applicable'),(vedha(True,18,9,False),'not_applicable'),(vedha(True,18,9),'unknown'),
        (alinda_side(True,1,'front'),'traditional_favourable'),(alinda_side(True,1,'right'),'traditional_favourable'),
        (alinda_side(True,1,'left'),'traditional_adverse'),(alinda_side(True,1,'rear'),'traditional_adverse'),
        (alinda_side(True,2,'left'),'not_applicable'),(alinda_side(False,1,'rear'),'not_applicable'),
        (alinda_side(True,1,'north'),'unknown'),(alinda_side(True,None,'front'),'unknown'),
        (alinda_height(True,2,3),'traditional_adverse'),(alinda_height(True,3,3),'specific_defect_not_triggered'),
        (alinda_height(True,4,3),'specific_defect_not_triggered'),(alinda_height(False,2,3),'not_applicable'),
        (alinda_height(True,2,None),'unknown'),(alinda_height(True,-1,3),'unknown')]
    for actual,expected in checks: assert actual['status']==expected, (actual,expected)
    print(f'{len(checks)} prototype checks passed')
