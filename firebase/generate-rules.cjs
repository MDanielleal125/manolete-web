const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const context={window:{}};
vm.runInNewContext(fs.readFileSync(path.join(root,'src/menu-data.js'),'utf8'),context);
const catalog=context.window.ManoleteMenu;
const valid=catalog.filter(p=>p.available!==false).map(p=>"((newData.child('id').val() === "+p.id+") && (newData.child('opt').val() >= 0) && (newData.child('opt').val() < "+(p.opts?.length||1)+"))").join(' || ') || 'false';
const rules={rules:{
  '.read':false,'.write':false,
  drafts:{$token:{
    '.read':"$token.matches(/^[A-Za-z0-9_-]{43}$/) && data.exists() && data.child('createdAt').val() <= now && data.child('createdAt').val() > now - 900000",
    '.write':"$token.matches(/^[A-Za-z0-9_-]{43}$/) && !data.exists() && newData.exists()",
    '.validate':"newData.hasChildren(['version','createdAt','lines','iv','ciphertext'])",
    version:{'.validate':'newData.val() === 1'},
    createdAt:{'.validate':'newData.isNumber() && newData.val() === now'},
    iv:{'.validate':"newData.isString() && newData.val().matches(/^[A-Za-z0-9_-]{16}$/)"},
    ciphertext:{'.validate':"newData.isString() && newData.val().length >= 24 && newData.val().length <= 100000 && newData.val().matches(/^[A-Za-z0-9_-]+$/)"},
    lines:{
      '.validate':"newData.hasChild('0')",
      $line:{
        '.validate':"$line.matches(/^(0|[1-9]|[1-4][0-9])$/) && newData.hasChildren(['id','opt','q']) && ("+valid+")",
        id:{'.validate':'newData.isNumber() && newData.val() % 1 === 0'},
        opt:{'.validate':'newData.isNumber() && newData.val() % 1 === 0'},
        q:{'.validate':'newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= 1 && newData.val() <= 20'},
        $other:{'.validate':false}
      }
    },
    $other:{'.validate':false}
  }}
}};
fs.writeFileSync(path.join(root,'firebase/database.rules.json'),JSON.stringify(rules,null,2)+'\n');
