"""Traditional arithmetic prototype; REF-001 PDF 203, 208–211 / printed 208, 213–216.
Not an empirical forecast. No implicit unit conversion or rounding."""
from fractions import Fraction

def positive_integer(x):
    return type(x) is int and x > 0

def yoni_info(remainder):
    index = remainder or 8
    names = ['Dhvaja','Dhuma','Simha','Kukkura','Vrsa','Khara','Gaja','Vayasa']
    # Names and parity from p214/p216. This is not measured compass bearing.
    return {'raw_remainder':remainder,'index':index,'name':names[index-1],
            'traditional_parity':'favorable' if index%2 else 'unfavorable'}

def ayadi(family, *, unit_verified=False, length=None, breadth=None, circumference=None, perimeter=None):
    if unit_verified is not True:
        return {'status':'unknown','reason':'source-specific canonical unit not verified'}
    if family == 'manasara':
        if not all(positive_integer(x) for x in (length,breadth,circumference)):
            return {'status':'unknown','reason':'positive integer L, B, C required in verified unit'}
        l,b,c=length,breadth,circumference
        result=dict(aya=8*l%12,vyaya=9*b%10,rksa=8*l%27,yoni=yoni_info(3*b%8),vara=9*c%7,tithi=9*c%30)
    elif family == 'perimeter':
        if not positive_integer(perimeter):
            return {'status':'unknown','reason':'positive integer perimeter required in verified unit'}
        p=perimeter
        result=dict(yoni=yoni_info(3*p%8),vyaya_alternatives={'3P_mod14':3*p%14,'9P_mod10':9*p%10},aya=8*p%12,rksa=8*p%27,tithi=8*p%30,vara=8*p%7,vayas=8*p//27)
    else:
        return {'status':'unknown','reason':'formula family not established'}
    return {'status':'computed_traditional_arithmetic','family':family,'source':'REF-001 PDF 210–211 / printed 215–216','values':result}

def proportion(height,breadth):
    try:
        if isinstance(height,bool) or isinstance(breadth,bool): raise ValueError()
        h,b=Fraction(str(height)),Fraction(str(breadth))
        if h<=0 or b<=0: raise ValueError()
    except (ValueError,ZeroDivisionError,TypeError): return {'status':'unknown'}
    r=h/b
    names={Fraction(1):'Santika',Fraction(5,4):'Paustika',Fraction(3,2):'Jayada',Fraction(7,4):'Sarvakamika / Dhanada',Fraction(2):'Adbhuta'}
    return {'ratio':str(r),'traditional_label':names.get(r),'source':'REF-001 PDF 203 / printed 208','scope':'architectural object; applicability to modern house unverified'}

if __name__=='__main__':
    v=ayadi('perimeter',perimeter=11,unit_verified=True)['values']
    assert v['yoni']['index']==1
    assert v['vyaya_alternatives']=={'3P_mod14':5,'9P_mod10':9}
    assert (v['aya'],v['rksa'],v['tithi'],v['vara'],v['vayas'])==(4,7,28,4,3)
    assert ayadi('perimeter',perimeter=8,unit_verified=True)['values']['yoni']['index']==8
    assert ayadi('perimeter',perimeter=11)['status']=='unknown'
    assert ayadi('perimeter',perimeter=11.5,unit_verified=True)['status']=='unknown'
    assert ayadi('manasara',length=12,breadth=8,circumference=40,unit_verified=True)['values']['rksa']==15
    assert ayadi('manasara',length=12,breadth=8,unit_verified=True)['status']=='unknown'
    assert proportion(7,4)['traditional_label']=='Sarvakamika / Dhanada'
    assert proportion(5,3)['traditional_label'] is None
    assert proportion(1,0)['status']=='unknown'
    print('11 tests passed')
