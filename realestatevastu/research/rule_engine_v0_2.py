"""Confidential prototype; traditional rule classification, not prosperity prediction."""
from math import isfinite

def evaluate_vedha(relevant_obstruction=None, distance=None, house_height=None):
    source = 'REF-001 PDF 330 / printed 337'
    if relevant_obstruction is False:
        return {'rule':'E05','status':'not_applicable','source':source}
    if relevant_obstruction is not True or any(not isinstance(x,(int,float)) or isinstance(x,bool) or not isfinite(x) for x in (distance,house_height)) or distance < 0 or house_height <= 0:
        return {'rule':'E05','status':'unknown','source':source}
    ratio=distance/house_height
    return {'rule':'E05','status':'clear_under_cited_distance_rule' if ratio>=2 else 'potential_vedha','distance_to_height_ratio':ratio,'source':source}

def evaluate_gate(relationship=None):
    source='REF-001 PDF 327 / printed 334; S.S. 39.11–17'
    states={'utsanga':'traditionally_auspicious','hinabahu':'traditionally_inauspicious','purnabahu':'traditionally_auspicious','pratyaksaya':'traditionally_inauspicious'}
    return {'rule':'E04','status':states.get(relationship,'unknown'),'source':source}

if __name__=='__main__':
    assert evaluate_vedha(True,18,9)['status']=='clear_under_cited_distance_rule'
    assert evaluate_vedha(True,17.9,9)['status']=='potential_vedha'
    assert evaluate_vedha(True,None,9)['status']=='unknown'
    assert evaluate_vedha(True,12,0)['status']=='unknown'
    assert evaluate_vedha(False)['status']=='not_applicable'
    assert evaluate_vedha(None,18,9)['status']=='unknown'
    assert evaluate_gate('purnabahu')['status']=='traditionally_auspicious'
    assert evaluate_gate('hinabahu')['status']=='traditionally_inauspicious'
    assert evaluate_gate('south')['status']=='unknown'
    print('9 prototype tests passed')
