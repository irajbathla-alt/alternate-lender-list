"""Research prototype: scope and evidence eligibility only. No prosperity scoring."""
from dataclasses import dataclass
from enum import Enum

class Status(str, Enum):
    ELIGIBLE = 'eligible_for_rule_evaluation'
    UNKNOWN = 'unknown'
    NOT_APPLICABLE = 'not_applicable'
    SAFETY_HOLD = 'safety_hold'

@dataclass(frozen=True)
class Rule:
    scopes: frozenset[str]
    source_verified: bool
    scope_verified: bool = True
    requires_measurement: bool = False


def applicability(rule: Rule, target_scope: str | None, *, measurement_verified=False,
                  safety_conflict=False) -> Status:
    if safety_conflict:
        return Status.SAFETY_HOLD
    if not target_scope or not rule.scope_verified or not rule.scopes:
        return Status.UNKNOWN
    if target_scope not in rule.scopes:
        return Status.NOT_APPLICABLE
    if not rule.source_verified or (rule.requires_measurement and not measurement_verified):
        return Status.UNKNOWN
    return Status.ELIGIBLE


def evidence_roots(passages):
    """Count only explicitly identified root passages; unknown roots stay unresolved."""
    return {root for root in passages if root is not None and root.strip()}


def functional_opening(kind):
    return True if kind == 'functional' else False if kind == 'symbolic' else None


def tests():
    temple = Rule(frozenset({'temple'}), True)
    home = Rule(frozenset({'residential'}), True)
    measured = Rule(home.scopes, True, requires_measurement=True)
    cases = [
        (applicability(temple, 'residential'), Status.NOT_APPLICABLE),
        (applicability(temple, 'temple'), Status.ELIGIBLE),
        (applicability(home, 'residential'), Status.ELIGIBLE),
        (applicability(home, None), Status.UNKNOWN),
        (applicability(Rule(home.scopes, False), 'residential'), Status.UNKNOWN),
        (applicability(Rule(home.scopes, True, False), 'residential'), Status.UNKNOWN),
        (applicability(Rule(frozenset(), True), 'residential'), Status.UNKNOWN),
        (applicability(measured, 'residential'), Status.UNKNOWN),
        (applicability(measured, 'residential', measurement_verified=True), Status.ELIGIBLE),
        (applicability(home, 'residential', safety_conflict=True), Status.SAFETY_HOLD),
        (applicability(temple, 'residential', safety_conflict=True), Status.SAFETY_HOLD),
        (evidence_roots(['SS:13', 'SS:13', 'Agni:104', None, '']), {'SS:13','Agni:104'}),
        (functional_opening('functional'), True),
        (functional_opening('symbolic'), False),
        (functional_opening('unknown'), None),
    ]
    for i,(actual,expected) in enumerate(cases,1):
        assert actual == expected, (i,actual,expected)
    print(f'{len(cases)}/{len(cases)} tests passed')

if __name__ == '__main__':
    tests()
