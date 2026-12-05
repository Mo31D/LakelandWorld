// A room has exactly one owner, including while a cancelled load settles.
type Disposable={dispose():void};
type Entry<T>={controller:AbortController;promise:Promise<T>;value?:T};
export class InteriorCache<T extends Disposable>{
 private entry?:Entry<T>;
 get state():'empty'|'loading'|'ready'{return this.entry?(this.entry.value?'ready':'loading'):'empty';}
 get(load:(signal:AbortSignal)=>Promise<T>):Promise<T>{
  if(this.entry)return this.entry.promise;
  const controller=new AbortController();
  const entry:Entry<T>={controller,promise:Promise.resolve().then(()=>load(controller.signal)).then(value=>{
   if(this.entry!==entry||controller.signal.aborted){value.dispose();throw new DOMException('Interior cancelled','AbortError');}
   entry.value=value;return value;
  }).catch(error=>{if(this.entry===entry)this.entry=undefined;throw error;})};
  this.entry=entry;return entry.promise;
 }
 clear(){const entry=this.entry;this.entry=undefined;if(!entry)return;entry.controller.abort();entry.value?.dispose();}
}
