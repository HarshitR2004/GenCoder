function generateStarterCode(language, inputType, numArgs, outputType) {
  console.log(language, inputType, numArgs, outputType)
  const argNames = Array.from({ length: numArgs }, (_, i) => `arg${i + 1}`);
  let code = '';

  if (language.name === 'python') {
    // Python function
    code += `def solution(${argNames.join(', ')}):\n`;

  } else if (language.name === 'cpp') {
    // C++ function
    const cppType =
      inputType === 'int' ? 'int' :
      inputType === 'string' ? 'string' : 'auto';

    const cppReturnType =
      outputType === 'int' ? 'int' :
      outputType === 'string' ? 'string' : 'auto';

    
    code += `${cppReturnType} solution(${argNames.map(a => `${cppType} ${a}`).join(', ')}) {\n`;
    code += `}\n`;

  } else if (language.name === 'java') {
    // Java function
    const javaType =
      inputType === 'int' ? 'int' :
      inputType === 'string' ? 'String' : 'Object';

    const javaReturnType =
      outputType === 'int' ? 'int' :
      outputType === 'string' ? 'String' : 'Object';

    code += `public class Solution {\n`;
    code += `    public static ${javaReturnType} solution(${argNames.map(a => `${javaType} ${a}`).join(', ')}) {\n`;
    code += `    }\n`;
    code += `}\n`;
  }

  return code;
}

export default generateStarterCode;
