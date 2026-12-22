import BezierSpiralDrawer from "./BezierSpiralDrawer";
import LaTeXRenderer from "./LaTeXRenderer";
import React from "react";

export const BezierSpiralDoc: React.FC = () => {
  return (
    <div className="text-left text-red-500">
      <div className="w-full mb-6">
        <BezierSpiralDrawer />
      </div>
      
      <h1 className="text-2xl font-bold text-red-500 mb-4">A Universal Spiral</h1>
      
      <h2 className="text-xl font-bold text-red-500 mb-3">Background</h2>
      <p className="text-red-500 mb-3 leading-relaxed">
        I was building a drawing environment where the users wanted to define many different shapes, 
        lines, arcs, beziers, etc, but they also wanted to optionally maintain tangency to adjacent shapes. 
        As a first try, I tried a "projection" approach, where I would locally project the shape to satisfy 
        the constraints, i.e., I would push the arcs to be as tangent as possible to the previous shape, 
        lines to previous arcs/lines.
      </p>
      
      <p className="text-red-500 mb-3 leading-relaxed">
        If you do this iteratively, it works OK, but sometimes, you would get some unusual outputs. 
        Arcs might be tangent but in the wrong direction, and without using some sort of global optimizer, 
        the problem seemed intractable. Moreover moving one arc in a chain of arcs would move all of the 
        arcs in the chain.
      </p>
      
      <p className="text-red-500 mb-3 leading-relaxed">
        So I thought about doing proper projection based dynamics, which would maybe provide the opportunity 
        to explore some other interesting properties such as minimizing jerk. And while I've built a 
        projection-based dynamics system, to port that to typescript would be a lot of work, and I wanted 
        a simpler answer to the problem.
      </p>
      
      <p className="text-red-500 mb-3 leading-relaxed">
        <strong className="font-bold">Enter the Bezier Spiral.</strong> A Bezier spiral is a spiral defined by cubic curves in polar coordinates. 
        In order to maintain tangency, I figured out how to compute the control points in cartesian space. 
        I think they're interesting enough to warrant a writeup, so here it is.
      </p>

      <h2 className="text-xl font-bold text-red-500 mb-3 mt-6">Derivation</h2>
      <p className="text-red-500 mb-3 leading-relaxed">
        A standard one-dimensional cubic spline is given by
      </p>

      <LaTeXRenderer>
        {"C(t) = (1-t)^3 b_0 + 3(1-t)^2 t\\, b_1 + 3(1-t)t^2\\, b_2 + t^3\\, b_3,\\quad t\\in[0,1]"}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">so that</p>

      <LaTeXRenderer>{"C(0) = b_0,\\quad C(1) = b_3."}</LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">Its derivative is</p>

      <LaTeXRenderer>
        {"C'(t) = 3\\Big[(1-t)^2 (b_1 - b_0) + 2(1-t)t\\, (b_2 - b_1) + t^2 (b_3 - b_2)\\Big]."}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">In particular,</p>

      <LaTeXRenderer>{"C'(0) = 3(b_1 - b_0)."}</LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        For two-dimensional curves, one often defines the curve in Cartesian coordinates by applying 
        the one-dimensional spline to each coordinate:
      </p>

      <LaTeXRenderer>{"x(t) = C_x(t),\\quad y(t) = C_y(t)."}</LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        For an arc (or circular segment) in polar coordinates, we use the parameterization
      </p>

      <LaTeXRenderer>
        {"A(t) = \\big( r,\\, \\theta(t) \\big),\\quad \\theta(t) = (1-t)\\theta_0 + t\\,\\theta_1 = \\theta_0 + t(\\theta_1 - \\theta_0)"}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        An Archimedean spiral can be viewed as a natural extension of an arc where both the radius and angle vary linearly:
      </p>

      <LaTeXRenderer>{"S(t) = \\big( r(t),\\, \\theta(t) \\big),"}</LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">with</p>

      <LaTeXRenderer>
        {"r(t) = (1-t)r_0 + t\\,r_1,\\quad \\theta(t) = (1-t)\\theta_0 + t\\,\\theta_1."}
      </LaTeXRenderer>

      <h2 className="text-xl font-bold text-red-500 mb-3 mt-6">Cubic Bezier Spiral</h2>
      <p className="text-red-500 mb-3 leading-relaxed">
        We generalize by replacing the simple linear interpolants with cubic Bezier splines:
      </p>

      <LaTeXRenderer>
        {"r(t) = (1-t)^3 r_0 + 3(1-t)^2t\\, r_1 + 3(1-t)t^2\\, r_2 + t^3\\, r_3,"}
      </LaTeXRenderer>

      <LaTeXRenderer>
        {"\\theta(t) = (1-t)^3 \\theta_0 + 3(1-t)^2t\\, \\theta_1 + 3(1-t)t^2\\, \\theta_2 + t^3\\, \\theta_3."}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        Thus the spiral in Cartesian coordinates becomes
      </p>

      <LaTeXRenderer>
        {"\\begin{align} x(t) &= r(t)\\cos\\theta(t), \\\\ y(t) &= r(t)\\sin\\theta(t). \\end{align}"}
      </LaTeXRenderer>

      <h2 className="text-xl font-bold text-red-500 mb-3 mt-6">Derivatives</h2>
      <p className="text-red-500 mb-3 leading-relaxed">
        Differentiating with respect to <em className="italic">t</em> yields
      </p>

      <LaTeXRenderer>
        {"\\begin{align} x'(t) &= r'(t)\\cos\\theta(t) - r(t)\\sin\\theta(t)\\,\\theta'(t), \\\\ y'(t) &= r'(t)\\sin\\theta(t) + r(t)\\cos\\theta(t)\\,\\theta'(t). \\end{align}"}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        At, say, <em className="italic">t</em>=0, we have (using the Bezier property)
      </p>

      <LaTeXRenderer>
        {"r(0)=r_0,\\quad \\theta(0)=\\theta_0,\\quad r'(0)=3(r_1-r_0),\\quad \\theta'(0)=3(\\theta_1-\\theta_0)"}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">Thus,</p>

      <LaTeXRenderer>
        {"\\begin{align} x'(0) &= 3(r_1 - r_0)\\cos\\theta_0 - r_0\\,3(\\theta_1-\\theta_0)\\sin\\theta_0, \\\\ y'(0) &= 3(r_1 - r_0)\\sin\\theta_0 + r_0\\,3(\\theta_1-\\theta_0)\\cos\\theta_0. \\end{align}"}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        For simplicity one may absorb the constant factor 3 in the control points or in the definition of the derivative.
      </p>

      <h2 className="text-xl font-bold text-red-500 mb-3 mt-6">Endpoint Tangent Matching</h2>
      <p className="text-red-500 mb-3 leading-relaxed">
        Suppose we wish for our spiral to have a specified Cartesian tangent, <strong className="font-bold">T</strong>=(t<sub>x</sub>,t<sub>y</sub>), 
        at the endpoint <em className="italic">t</em>=0. Let
      </p>

      <LaTeXRenderer>{"A = \\cos\\theta_0,\\quad B = \\sin\\theta_0."}</LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        A little algebra leads us to the following linear relationships:
      </p>

      <LaTeXRenderer>
        {"\\begin{align} t_x + r_0 A - r_0\\theta_0 B &= r_1 A - r_0\\theta_1 B, \\\\ t_y + r_0 B + r_0\\theta_0 A &= r_1 B + r_0\\theta_1 A. \\end{align}"}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        This can be written in matrix form as
      </p>

      <LaTeXRenderer>
        {"\\begin{bmatrix} A & -r_0 B \\\\ B & r_0 A \\end{bmatrix} \\begin{bmatrix} r_1 \\\\ \\theta_1 \\end{bmatrix} = \\begin{bmatrix} t_x + r_0 A - r_0\\theta_0 B \\\\ t_y + r_0 B + r_0\\theta_0 A \\end{bmatrix}."}
      </LaTeXRenderer>

      <p className="text-red-500 mb-3 leading-relaxed">
        Solving this system provides the values <em className="italic">r</em>₁ and <em className="italic">θ</em>₁ 
        required for the cubic Bezier spiral to have the desired endpoint tangent.
      </p>
    </div>
  );
};
