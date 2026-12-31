const { test } = require("node:test");
const assert = require("node:assert/strict");
const bcrypt = require("bcryptjs");
const express = require("express");
const modelPath = require.resolve("../models/User");
const records = new Map();
let fail = false;
let conflict = false;
let nextId = 1;
class FakeUser {
  constructor(fields) { Object.assign(this, fields, { _id: String(nextId++) }); }
  async save() {
    if (records.has(this.email)) throw Object.assign(new Error("private database message"), { code: 11000 });
    records.set(this.email, this);
  }
  static async findOne({ email }) {
    if (fail) throw new Error("private-database-diagnostic");
    return records.has(email) ? { ...records.get(email) } : null;
  }
  static async updateOne(filter, { $set }) {
    if (conflict) return { modifiedCount: 0 };
    const record = [...records.values()].find(u => u._id === filter._id && u.password === filter.password);
    if (!record) return { modifiedCount: 0 };
    Object.assign(record, $set);
    return { modifiedCount: 1 };
  }
}
require.cache[modelPath] = { id: modelPath, filename: modelPath, loaded: true, exports: FakeUser };
const router = require("../routes/userRoutes");

test("HTTP account credential protection", async t => {
  const app = express();
  app.use(express.json());
  app.use("/api/user", router);
  const server = await new Promise(resolve => { const s = app.listen(0, "127.0.0.1", () => resolve(s)); });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = "http://127.0.0.1:" + server.address().port + "/api/user";
  const post = async (path, body) => {
    const response = await fetch(base + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { status: response.status, body: await response.json() };
  };
  const email = "fictional@example.invalid", password = "ExamplePassphrase12!", next = "NewPassphrase2026!";
  await t.test("signup allows only public response fields and stores real bcrypt hash", async () => {
    const response = await post("/signup", { username: "Fictional", email, password, isAdmin: true });
    assert.equal(response.status, 200);
    assert.deepEqual(Object.keys(response.body.user).sort(), ["_id","email","username"]);
    assert.equal(await bcrypt.compare(password, records.get(email).password), true);
    assert.equal(records.get(email).isAdmin, undefined);
  });
  await t.test("legacy reset never updates an existing or unknown account", async () => {
    const before = records.get(email).password;
    for (const target of [email,"unknown@example.invalid"]) assert.equal((await post("/reset-password",{email:target,newPassword:next})).status,410);
    assert.equal(records.get(email).password,before);
  });
  await t.test("invalid and missing accounts have identical response", async () => {
    assert.deepEqual(await post("/login",{email,password:"wrong"}),await post("/login",{email:"unknown@example.invalid",password:"wrong"}));
    assert.equal((await post("/login",{email,password:"wrong"})).status,400);
    assert.equal((await post("/login",{email,password})).status,200);
  });
  await t.test("rejects object input and bcrypt truncation", async () => {
    for (const body of [{email:{$ne:null},password},{email,password:[]},{email,password:"💡".repeat(19)}])
      assert.equal((await post("/login",body)).status,400);
    assert.equal((await post("/signup",{email:"new@example.invalid",username:"Example",password:"short"})).status,400);
  });
  await t.test("current password mandatory and incorrect user/current password fail closed", async () => {
    const before = records.get(email).password;
    assert.equal((await post("/change-password",{email,newPassword:next})).status,400);
    const wrong = await post("/change-password",{email,currentPassword:"wrong",newPassword:next});
    assert.equal(wrong.status,400);
    assert.deepEqual(wrong,await post("/change-password",{email:"unknown@example.invalid",currentPassword:"wrong",newPassword:next}));
    assert.equal(records.get(email).password,before);
  });
  await t.test("stale credential compare-and-swap fails; valid change updates hash", async () => {
    const before = records.get(email).password;
    conflict = true;
    assert.equal((await post("/change-password",{email,currentPassword:password,newPassword:next})).status,400);
    conflict = false;
    assert.equal(records.get(email).password,before);
    assert.equal((await post("/change-password",{email,currentPassword:password,newPassword:next})).status,200);
    assert.equal(await bcrypt.compare(next,records.get(email).password),true);
    assert.equal((await post("/login",{email,password})).status,400);
    const login = await post("/login",{email,password:next});
    assert.equal(login.status,200);
    assert.deepEqual(Object.keys(login.body.user).sort(),["_id","email","username"]);
  });
  await t.test("storage failure never serializes database diagnostics", async () => {
    fail = true;
    for (const [path,body] of [["/login",{email,password:next}],["/signup",{email,password:next,username:"x"}],["/change-password",{email,currentPassword:next,newPassword:password}]]) {
      assert.deepEqual(await post(path,body),{status:500,body:{message:"Unable to complete request"}});
    }
    fail = false;
  });
});
