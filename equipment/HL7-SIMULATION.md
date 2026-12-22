# 합성 HL7 파일 시험 프로필

이 프로필은 직접 만든 예제 파일을 검사 수신함까지 전달하는 오프라인 시험이다. 일반 HL7 호환성, 삼성 PT10V 지원, 실장비 검증을 뜻하지 않는다. 실제 장비·고객 파일을 사용하지 않는다. TCP/MLLP 수신, 폴더 감시, ACK 송신이나 장비 설정 변경을 하지 않는다.

## 사용

공개 차트의 장비 연동 → **합성 HL7 시험 파일 읽기**에서 `equipment/examples/synthetic-result.hl7`을 선택한다. 해당 파일은 동물 이름·고객 연락처 대신 TEST 식별번호와 고정 시험 표시만 포함한다. 브라우저는 파일을 서버에 업로드하지 않고 로컬에서 변환한다. 파일 이름과 원문을 저장하지 않으며 변환된 시험 식별번호·검사 일시·검사 코드/이름/값/단위를 수신함에 저장한다.

```text
node equipment/bridge-simulator.mjs receive --db <시험DB> --input equipment/examples/synthetic-result.hl7 --format hl7-simulation
node equipment/bridge-simulator.mjs list --db <시험DB>
node equipment/bridge-simulator.mjs export --db <시험DB> --id <반환된ID> --output <새시험결과.json>
```

명시한 파일만 읽는다. CLI는 UTF-8 해석 오류·128KB 초과·지원하지 않는 파일을 DB 생성 전에 거부한다. 기존 JSON 수신과 내보내기를 유지하며 내보내기는 기존 파일을 덮어쓰지 않는다. 오프라인 DB와 브라우저의 반영 상태는 자동 동기화되지 않는다.

## 제한된 필드

UTF-8, 128KB 이하, 기본 구분자 `|`와 `^~\&`, 단일 MSH → PID → OBR → 1~50개 OBX 순서만 허용한다. CR, LF, CRLF 줄 구분과 시작 BOM을 허용한다. 중간 빈 줄·연속 메시지·추가 세그먼트·정의하지 않은 값 있는 필드는 거부한다. 일반 HL7 필수 필드와 문자 집합 협상 전체를 구현한 적합성 프로필이 아니다.

| 위치 | 허용 내용 |
|---|---|
| MSH-3 / MSH-5 | `VETDESK-SIM` / `VETDESK` 고정 |
| MSH-7 / MSH-10 | 시간대 포함 메시지 일시 / TEST 메시지 ID |
| MSH-9 / MSH-11 / MSH-12 | `ORU^R01` / `T` / `2.5` 고정 |
| PID-1 / PID-3 / PID-5 | `1` / TEST 동물 ID / `TEST^ANIMAL` 고정 |
| OBR-1 / OBR-2 / OBR-4 / OBR-7 | `1` / TEST 주문 ID / `TEST^Synthetic panel` / 검사 일시 |
| OBX-1 / OBX-2 / OBX-3 | 연속 순번 / `NM` 또는 `ST` / 항목 코드^이름 |
| OBX-5 / OBX-6 / OBX-11 | 단일 값 / 단일 단위 코드 또는 빈 값 / `F` 고정 |

TEST ID는 `TEST-`로 시작하고 영문·숫자·마침표·밑줄·하이픈만 사용한다. 이름·주소·연락처 필드는 허용하지 않는다. 검사 이름/문자열 값은 시험자가 합성 값만 작성해야 하며, TEST 표시는 실제 자료를 자동 익명화하지 않는다.

일시는 `YYYYMMDDHHmmss+HHmm` 또는 음수 시간대이며 실제 달력 날짜/시각까지 검증한다. 값·단위를 임의 보정하거나 수치 판독하지 않는다. NM은 지수 표기 없는 단일 십진수만 허용하고 원래 소수 자릿수를 보존한다. 복합 단위·반복/이스케이프·참고범위·비정상 플래그·예비/정정 결과는 현재 지원하지 않으며 조용히 버리지 않고 파일 전체를 거부한다.

이 예제에서만 OBR-2 주문 ID를 내부 시험 검체 키로 사용한다. 실제 장비의 검체 ID 위치를 추정하는 규칙이 아니다. 실제 구현에서는 규격서에 따른 검체·주문·메시지·정정 식별자를 별도로 확인해야 한다. 현재 변환 결과의 deviceId는 `file-simulation`이다. 모든 항목을 검증한 다음 기존 장비+검체 중복 검사, 동물 매핑, 진행 중 진료와 직접 확인 절차를 거친다. 파일 읽기만으로 차트에 자동 반영하지 않는다.

## 참고

필드 위치와 ORU 구조는 [HL7 v2.5 제7장](https://www.hl7.eu/HL7v2x/v25/std25/ch07.html), 메시지 헤더/처리 모드는 [제2장](https://www.hl7.eu/HL7v2x/v25/std25/ch02.html), 동물 식별에 사용하는 PID 위치는 [제3장](https://www.hl7.eu/HL7v2x/v25/std25/ch03.html)을 확인했다. 이 제한된 예제에 대한 설계 선택과 실제 장비 프로토콜은 구분한다.
