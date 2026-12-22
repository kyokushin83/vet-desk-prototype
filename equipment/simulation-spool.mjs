import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {randomUUID} from 'node:crypto';
const require=createRequire(import.meta.url),domain=require('../hospital/device-domain.js');

// Offline simulation storage only. No network listener, folder watcher, or device adapter.
export function openSimulationSpool(path){
 const db=new DatabaseSync(path);
 db.exec('PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS simulation_inbox (id TEXT PRIMARY KEY, device_id TEXT NOT NULL, sample_id TEXT NOT NULL, payload TEXT NOT NULL, received_at TEXT NOT NULL, UNIQUE(device_id,sample_id))');
 return {
  receive(input){const payload=domain.normalize(input),serialized=JSON.stringify(payload);db.exec('BEGIN IMMEDIATE');try{const old=db.prepare('SELECT id,payload FROM simulation_inbox WHERE device_id=? AND sample_id=?').get(payload.deviceId,payload.sampleId);if(old){if(old.payload!==serialized)throw Error('같은 검체 식별번호의 결과 내용이 다릅니다. 기존 수신값을 보존합니다.');db.exec('COMMIT');return {id:old.id,duplicate:true}}const id=randomUUID();db.prepare('INSERT INTO simulation_inbox (id,device_id,sample_id,payload,received_at) VALUES (?,?,?,?,?)').run(id,payload.deviceId,payload.sampleId,serialized,new Date().toISOString());db.exec('COMMIT');return {id,duplicate:false}}catch(error){db.exec('ROLLBACK');throw error}},
  list(){return db.prepare('SELECT id,received_at AS receivedAt FROM simulation_inbox ORDER BY received_at,id').all().map(r=>({...r}))},
  read(id){const row=db.prepare('SELECT payload FROM simulation_inbox WHERE id=?').get(id);if(!row)throw Error('시험 수신 기록을 찾을 수 없습니다.');return domain.normalize(JSON.parse(row.payload))},
  close(){db.close()}
 };
}
