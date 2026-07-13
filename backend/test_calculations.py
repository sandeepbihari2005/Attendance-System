import math
import pytest

# Core math calculations extracted from backend logic for unit testing
def calculate_percentage(present: int, absent: int) -> float:
    total = present + absent
    if total == 0:
        return 100.0
    return (present / total) * 100.0

def calculate_safe_bunks(present: int, absent: int, target: float) -> int:
    total = present + absent
    percentage = calculate_percentage(present, absent)
    if percentage < target or total == 0:
        return 0
    t_val = target / 100.0
    safe_bunks = int(math.floor((present - t_val * total) / t_val))
    return max(0, safe_bunks)

def calculate_classes_needed(present: int, absent: int, target: float) -> int:
    total = present + absent
    percentage = calculate_percentage(present, absent)
    if percentage >= target:
        return 0
    t_val = target / 100.0
    classes_needed = int(math.ceil((t_val * total - present) / (1 - t_val)))
    return max(0, classes_needed)

# UNIT TESTS

def test_initial_state():
    # 0 classes held
    assert calculate_percentage(0, 0) == 100.0
    assert calculate_safe_bunks(0, 0, 75.0) == 0
    assert calculate_classes_needed(0, 0, 75.0) == 0

def test_attendance_percentage():
    assert calculate_percentage(15, 5) == 75.0
    assert calculate_percentage(10, 10) == 50.0
    assert calculate_percentage(20, 0) == 100.0

def test_safe_bunks_threshold():
    # Target 75.0%
    # 15 present, 5 absent (75%) -> should have 0 safe bunks
    assert calculate_safe_bunks(15, 5, 75.0) == 0
    
    # 16 present, 4 absent (80%) -> can bunk 1 class safely
    # If bunked: 16/21 = 76.19% (safe)
    # If bunked 2: 16/22 = 72.73% (unsafe)
    assert calculate_safe_bunks(16, 4, 75.0) == 1
    
    # 19 present, 1 absent (95%) -> target 75%
    # floor((19 - 0.75 * 20) / 0.75) = floor((19 - 15) / 0.75) = floor(4 / 0.75) = floor(5.33) = 5
    # If bunked 5: 19/25 = 76.0% (safe)
    # If bunked 6: 19/26 = 73.07% (unsafe)
    assert calculate_safe_bunks(19, 1, 75.0) == 5

def test_classes_needed_recovery():
    # Target 75.0%
    # 10 present, 10 absent (50%) -> need 20 consecutive classes
    # If attended 20: 30 / 40 = 75%
    assert calculate_classes_needed(10, 10, 75.0) == 20
    
    # 14 present, 6 absent (70%) -> need 4 consecutive classes
    # If attended 4: 18 / 24 = 75%
    assert calculate_classes_needed(14, 6, 75.0) == 4
    
    # Already above target -> needs 0
    assert calculate_classes_needed(16, 4, 75.0) == 0
