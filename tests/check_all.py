#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""모든 페이지 테스트를 한 번에 실행. 페이지별 단독 실행도 가능.

    venv-win/Scripts/python.exe web/tests/check_all.py           # 전체
    venv-win/Scripts/python.exe web/tests/check_all.py journey   # 이름 필터
"""

import io
import os
import subprocess
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
FILES = ["check_index.py", "check_journey.py", "check_potential.py",
         "check_potential_party.py", "check_buff.py"]


def main():
    want = sys.argv[1:] or FILES
    targets = [f for f in FILES if any(w in f for w in want)] or FILES
    rc = 0
    for f in targets:
        path = os.path.join(HERE, f)
        print(f"\n== {f}")
        proc = subprocess.run([sys.executable, path])
        if proc.returncode != 0:
            rc = 1
    print("\n== 결과:", "전부 통과" if rc == 0 else "실패 있음")
    return rc


if __name__ == "__main__":
    sys.exit(main())
