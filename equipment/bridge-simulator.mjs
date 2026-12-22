import {readFile,writeFile,stat} from 'node:fs/promises';
import {openSimulationSpool} from './simulation-spool.mjs';
const [action,...args]=process.argv.slice(2),options=new Map();
try{
 if(!['receive','list','export'].includes(action)||args.length%2)throw Error('Usage: bridge-simulator.mjs receive --db FILE --input JSON | list --db FILE | export --db FILE --id ID --output JSON');
 for(let i=0;i<args.length;i+=2){if(!['--db','--input','--id','--output'].includes(args[i])||options.has(args[i])||!args[i+1])throw Error('Invalid option');options.set(args[i],args[i+1])}
 if(!options.get('--db'))throw Error('--db is required');
 if(action==='receive'&&!options.get('--input'))throw Error('--input is required');
 if(action==='export'&&(!options.get('--id')||!options.get('--output')))throw Error('--id and --output are required');
 let input;if(action==='receive'){const info=await stat(options.get('--input'));if(!info.isFile()||info.size>131072)throw Error('가상 JSON 파일은 128KB 이하만 허용합니다.');input=JSON.parse(await readFile(options.get('--input'),'utf8'))}
 const spool=openSimulationSpool(options.get('--db'));
 try{if(action==='receive')process.stdout.write(JSON.stringify(spool.receive(input))+'\n');if(action==='list')process.stdout.write(JSON.stringify(spool.list())+'\n');if(action==='export'){await writeFile(options.get('--output'),JSON.stringify(spool.read(options.get('--id')),null,2)+'\n',{flag:'wx',mode:0o600});process.stdout.write(JSON.stringify({exported:true})+'\n')}}finally{spool.close()}
}catch(error){process.stderr.write('가상 수신 시험 실패: '+error.message+'\n');process.exitCode=1}
