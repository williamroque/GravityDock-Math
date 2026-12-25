import type { GravityDockAPI, NodeDefinition } from '@gravitydock/types';
import { deserializeDataframeInputs, serializeDataframeOutputs } from './utils/dataframe';

import { MathExpressionNode } from './nodes/expressions/MathExpressionNode';
import { EvaluateScalarNode } from './nodes/expressions/EvaluateScalarNode';
import { EvaluateDataframeNode } from './nodes/expressions/EvaluateDataframeNode';
import { MathFunctionNode } from './nodes/expressions/MathFunctionNode';
import { ArrayMathNode } from './nodes/expressions/ArrayMathNode';
import { ArrayReduceNode } from './nodes/expressions/ArrayReduceNode';
import { MathConstantNode } from './nodes/expressions/MathConstantNode';

import { DifferentiateNode } from './nodes/symbolic/DifferentiateNode';
import { IntegrateNode } from './nodes/symbolic/IntegrateNode';
import { LimitNode } from './nodes/symbolic/LimitNode';
import { SolveNode } from './nodes/symbolic/SolveNode';
import { AlgebraNode } from './nodes/symbolic/AlgebraNode';
import { SubstituteNode } from './nodes/symbolic/SubstituteNode';
import { TaylorSeriesNode } from './nodes/symbolic/TaylorSeriesNode';
import { NumericalSolveNode } from './nodes/symbolic/NumericalSolveNode';
import { SummationNode } from './nodes/symbolic/SummationNode';
import { OdeSolverNode } from './nodes/symbolic/OdeSolverNode';

import { MatrixNode } from './nodes/linear-algebra/MatrixNode';
import { SpecialMatrixNode } from './nodes/linear-algebra/SpecialMatrixNode';
import { MatrixOperationNode } from './nodes/linear-algebra/MatrixOperationNode';
import { MatrixTransformNode } from './nodes/linear-algebra/MatrixTransformNode';
import { MatrixPropertyNode } from './nodes/linear-algebra/MatrixPropertyNode';
import { MatrixSolveNode } from './nodes/linear-algebra/MatrixSolveNode';
import { MatrixEigenNode } from './nodes/linear-algebra/MatrixEigenNode';
import { MatrixDecomposeNode } from './nodes/linear-algebra/MatrixDecomposeNode';
import { MatrixManipulateNode } from './nodes/linear-algebra/MatrixManipulateNode';

import { LinspaceNode } from './nodes/sequences/LinspaceNode';
import { LogspaceNode } from './nodes/sequences/LogspaceNode';
import { MeshgridNode } from './nodes/sequences/MeshgridNode';
import { InterpolateNode } from './nodes/sequences/InterpolateNode';
import { FftNode } from './nodes/sequences/FftNode';

import { ComplexNode } from './nodes/number-systems/ComplexNode';
import { CombinatoricsNode } from './nodes/number-systems/CombinatoricsNode';
import { NumberTheoryNode } from './nodes/number-systems/NumberTheoryNode';

import { ExpressionToLatexNode } from './nodes/latex/ExpressionToLatexNode';
import { LatexTemplateNode } from './nodes/latex/LatexTemplateNode';
import { LatexToExpressionNode } from './nodes/latex/LatexToExpressionNode';
import { LatexRenderNode } from './nodes/latex/LatexRenderNode';

declare const gravityDock: GravityDockAPI;

const nodes: NodeDefinition[] = [
    new MathExpressionNode(),
    new EvaluateScalarNode(),
    new EvaluateDataframeNode(),
    new MathFunctionNode(),
    new ArrayMathNode(),
    new ArrayReduceNode(),
    new MathConstantNode(),
    new DifferentiateNode(),
    new IntegrateNode(),
    new LimitNode(),
    new SolveNode(),
    new AlgebraNode(),
    new SubstituteNode(),
    new TaylorSeriesNode(),
    new NumericalSolveNode(),
    new SummationNode(),
    new OdeSolverNode(),
    new MatrixNode(),
    new SpecialMatrixNode(),
    new MatrixOperationNode(),
    new MatrixTransformNode(),
    new MatrixPropertyNode(),
    new MatrixSolveNode(),
    new MatrixEigenNode(),
    new MatrixDecomposeNode(),
    new MatrixManipulateNode(),
    new LinspaceNode(),
    new LogspaceNode(),
    new MeshgridNode(),
    new InterpolateNode(),
    new FftNode(),
    new ComplexNode(),
    new CombinatoricsNode(),
    new NumberTheoryNode(),
    new ExpressionToLatexNode(),
    new LatexTemplateNode(),
    new LatexToExpressionNode(),
    new LatexRenderNode(),
];

const nodeMap = new Map<string, NodeDefinition>(nodes.map((n) => [n.typeId, n]));

const serializableNodes = nodes.map((n) => ({
    typeId: n.typeId,
    displayName: n.displayName,
    description: n.description,
    category: n.category,
    nodeInterface: n.nodeInterface,
    visible: n.visible,
    inputs: n.inputs,
    outputs: n.outputs,
    properties: n.properties,
    dynamicInputs: n.dynamicInputs,
    dynamicOutputs: n.dynamicOutputs,
}));

gravityDock.registerNodes(serializableNodes);

gravityDock.onEvaluateNode(async ({ typeId, inputs, properties }: any) => {
    const node = nodeMap.get(typeId);
    if (!node) {
        throw new Error(`Unknown node type: ${typeId}`);
    }
    const parsedInputs = deserializeDataframeInputs(inputs);
    const result = await node.evaluate(parsedInputs, properties);
    return serializeDataframeOutputs(result);
});
