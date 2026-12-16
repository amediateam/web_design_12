import ts from 'typescript';
import {readFileSync} from 'node:fs';
const src=ts.createSourceFile('module.mjs',readFileSync(0,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
const imports=[];let exportCount=0,dynamicNonliteralCount=0;
function add(node,kind){if(node&&ts.isStringLiteralLike(node))imports.push({specifier:node.text,kind});}
function walk(n){
 if(ts.isImportDeclaration(n))add(n.moduleSpecifier,'static');
 if(ts.isExportDeclaration(n)){add(n.moduleSpecifier,'reexport');exportCount+=n.exportClause&&ts.isNamedExports(n.exportClause)?n.exportClause.elements.length:1;}
 else if(ts.isExportAssignment(n))exportCount++;
 else if(ts.canHaveModifiers(n)&&ts.getModifiers(n)?.some(m=>m.kind===ts.SyntaxKind.ExportKeyword))exportCount+=ts.isVariableStatement(n)?n.declarationList.declarations.length:1;
 if(ts.isCallExpression(n)&&n.expression.kind===ts.SyntaxKind.ImportKeyword){if(n.arguments.length&&ts.isStringLiteralLike(n.arguments[0]))add(n.arguments[0],'dynamic');else dynamicNonliteralCount++;}
 ts.forEachChild(n,walk);
}
walk(src);
console.log(JSON.stringify({parseStatus:src.parseDiagnostics.length?'DIAGNOSTICS':'OK',diagnosticCount:src.parseDiagnostics.length,imports,importCount:imports.length,exportCount,dynamicNonliteralCount}));