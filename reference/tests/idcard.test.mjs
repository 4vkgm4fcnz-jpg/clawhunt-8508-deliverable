import test from "node:test";
import assert from "node:assert/strict";
import {
  idCheckDigit, validateIdCard, validatePhone, validateName, maskIdCard, maskPhone,
} from "../js/idcard.js";
import SEED from "../js/seed.js";

const patients = SEED.patients.patients;

test("6 位示例就诊人的身份证号全部通过校验", () => {
  assert.equal(patients.length, 6);
  for (const p of patients) {
    const r = validateIdCard(p.id_card);
    assert.equal(r.ok, true, `${p.id} ${p.id_card} 应通过`);
    assert.equal(r.code, "OK");
  }
});

test("校验位错误被拒绝（INVALID_IDCARD）", () => {
  const id = patients[0].id_card;
  const wrong = id.slice(0, 17) + (id[17] === "0" ? "1" : "0");
  const r = validateIdCard(wrong);
  assert.equal(r.ok, false);
  assert.equal(r.code, "INVALID_IDCARD");
});

test("长度不足或含非法字符被拒绝", () => {
  assert.equal(validateIdCard("61011319860312001").ok, false);
  assert.equal(validateIdCard("61011319860312001A").ok, false);
  assert.equal(validateIdCard("").ok, false);
});

test("非法出生日期被拒绝（即使校验位正确）", () => {
  const first17 = "61011319990230001";
  const id = first17 + idCheckDigit(first17);
  const r = validateIdCard(id);
  assert.equal(r.ok, false);
  assert.equal(r.code, "INVALID_IDCARD");
});

test("性别位：第 17 位奇数为男、偶数为女，并解析出生日期", () => {
  const male = validateIdCard(patients[0].id_card);
  const female = validateIdCard(patients[1].id_card);
  assert.equal(male.gender, "male");
  assert.equal(female.gender, "female");
  assert.equal(male.birth, "1986-03-12");
  assert.equal(female.birth, "1992-07-25");
});

test("手机号规则 ^1[3-9]\\d{9}$", () => {
  assert.equal(validatePhone("13900010001").ok, true);
  assert.equal(validatePhone("139-0001-0001").ok, true);
  assert.equal(validatePhone("12900010001").code, "INVALID_PHONE");
  assert.equal(validatePhone("1390001000").code, "INVALID_PHONE");
});

test("姓名 2–20 字且仅中文/字母/间隔号", () => {
  assert.equal(validateName("陈砚舟").ok, true);
  assert.equal(validateName(" 阿依古丽·买买提 ").ok, true);
  assert.equal(validateName("陈").code, "INVALID_NAME");
  assert.equal(validateName("陈砚舟123").code, "INVALID_NAME");
  assert.equal(validateName("").code, "INVALID_NAME");
});

test("脱敏：身份证保留前 4 后 4，手机保留前 3 后 4", () => {
  assert.equal(maskIdCard("610113198603120018"), "6101**********0018");
  assert.equal(maskPhone("13900010001"), "139****0001");
});
