const maxReplayHash = 10000;

function byteString(bytes) {
  let result = '';
  for (let i=0;i<bytes.length;i+=4096) result+=String.fromCharCode(...bytes.subarray(i,i+4096));
  return result;
}

async function encodeReplay(tracks) {
  if (!globalThis.CompressionStream) return '';
  const compact = tracks.map(track => track.map(({x,y,face,pose}) => [Math.round(x*10),Math.round(y*10),face,pose]));
  const raw = new Blob([JSON.stringify(compact)]);
  const zipped = await new Response(raw.stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer();
  const code = btoa(byteString(new Uint8Array(zipped))).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
  return code.length<=maxReplayHash ? code : '';
}

async function decodeReplay(code, copyCount, frames) {
  if (!globalThis.DecompressionStream || !code || code.length>maxReplayHash || !/^[\w-]+$/.test(code)) return null;
  try {
    const bytes=Uint8Array.from(atob(code.replaceAll('-','+').replaceAll('_','/')),ch=>ch.charCodeAt(0));
    const reader=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
    const decoder=new TextDecoder();
    let json='';
    while (true) {
      const {value,done}=await reader.read();
      if (done) break;
      json+=decoder.decode(value,{stream:true});
      if (json.length>220000) { await reader.cancel();return null; }
    }
    const tracks=JSON.parse(json+decoder.decode());
    if (!Array.isArray(tracks)||tracks.length!==copyCount+1||tracks.at(-1)?.length!==frames+1) return null;
    return tracks.map(track=>{
      if (!Array.isArray(track)||!track.length||track.length>2401) throw new Error('Invalid replay');
      return track.map(frame=>{
        if (!Array.isArray(frame)||frame.length!==4) throw new Error('Invalid frame');
        const [x,y,face,pose]=frame;
        if (!Number.isInteger(x)||x<0||x>9600||!Number.isInteger(y)||y<0||y>5200||![-1,1].includes(face)||![0,1,2].includes(pose)) throw new Error('Invalid frame');
        return {x:x/10,y:y/10,face,pose};
      });
    });
  } catch { return null; }
}
