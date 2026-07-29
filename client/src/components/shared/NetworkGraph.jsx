import { useEffect, useRef, useState } from 'react';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';
import { select } from 'd3-selection';
import { drag as d3Drag } from 'd3-drag';
import { zoom as d3Zoom } from 'd3-zoom';

const NODE_COLORS = {
  investigation: '#6366f1',
  case: '#f59e0b',
  report: '#ef4444',
  scan: '#22c55e',
  phone: '#3b82f6',
  email: '#a855f7',
  website: '#ec4899',
  wallet: '#14b8a6',
  qr_code: '#f97316',
  text: '#6b7280',
  url: '#ec4899',
  image: '#8b5cf6',
  fingerprint: '#e11d48',
  default: '#6b7280',
};

export default function NetworkGraph({ data, title }) {
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: 600, height: 400 });
  const [tooltip, setTooltip] = useState(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width } = entry.contentRect;
        setDimensions({ width: Math.max(300, width), height: Math.max(300, Math.min(600, width * 0.6)) });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!svgRef.current || !data?.nodes?.length) return;

    const { width, height } = dimensions;
    const svg = select(svgRef.current);
    svg.selectAll('*').remove();

    const nodes = data.nodes.map((n, i) => ({ ...n, index: i }));
    const edges = (data.edges || []).map((e) => ({ ...e }));

    const simulation = forceSimulation(nodes)
      .force('link', forceLink(edges).id((d) => d.id).distance(100))
      .force('charge', forceManyBody().strength(-200))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collision', forceCollide(25));

    const g = svg.append('g');

    const link = g.append('g').selectAll('line')
      .data(edges).join('line')
      .attr('stroke', '#d1d5db')
      .attr('stroke-width', (d) => (d.weight || 0.5) * 3)
      .attr('stroke-opacity', 0.6);

    const node = g.append('g').selectAll('circle')
      .data(nodes).join('circle')
      .attr('r', (d) => Math.max(6, Math.min(14, (d.risk || 30) / 10)))
      .attr('fill', (d) => NODE_COLORS[d.type] || NODE_COLORS.default)
      .attr('stroke', '#fff')
      .attr('stroke-width', 1.5)
      .style('cursor', 'pointer')
      .on('mouseenter', (event, d) => {
        setTooltip({ x: event.offsetX, y: event.offsetY, data: d });
        select(event.target).attr('stroke-width', 3).attr('stroke', '#000');
      })
      .on('mouseleave', (event) => {
        setTooltip(null);
        select(event.target).attr('stroke-width', 1.5).attr('stroke', '#fff');
      })
      .call(d3Drag()
        .on('start', (event, d) => { if (!event.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
        .on('drag', (event, d) => { d.fx = event.x; d.fy = event.y; })
        .on('end', (event, d) => { if (!event.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; })
      );

    const label = g.append('g').selectAll('text')
      .data(nodes).join('text')
      .text((d) => {
        const label = d.label || '';
        return label.length > 20 ? label.slice(0, 18) + '..' : label;
      })
      .attr('font-size', '9px')
      .attr('dx', 12)
      .attr('dy', 4)
      .attr('fill', '#6b7280')
      .style('pointer-events', 'none');

    simulation.on('tick', () => {
      link.attr('x1', (d) => d.source.x).attr('y1', (d) => d.source.y)
          .attr('x2', (d) => d.target.x).attr('y2', (d) => d.target.y);
      node.attr('cx', (d) => d.x).attr('cy', (d) => d.y);
      label.attr('x', (d) => d.x).attr('y', (d) => d.y);
    });

    const zoomBehavior = d3Zoom().scaleExtent([0.3, 4]).on('zoom', (event) => {
      g.attr('transform', event.transform);
    });
    svg.call(zoomBehavior);

    return () => { simulation.stop(); };
  }, [data, dimensions]);

  return (
    <div ref={containerRef} className="relative bg-gray-50 dark:bg-[#0B1220] rounded-lg border border-gray-200 dark:border-[#334155]">
      {title && <h3 className="text-sm font-semibold text-gray-700 dark:text-[#94A3B8] px-4 pt-3">{title}</h3>}
      {data?.nodes?.length > 0 ? (
        <svg ref={svgRef} width={dimensions.width} height={dimensions.height} className="w-full" />
      ) : (
        <div className="flex items-center justify-center py-16 text-gray-400">
          <p className="text-sm">No network data to display</p>
        </div>
      )}
      {tooltip && (
        <div className="absolute bg-white dark:bg-[#1E293B] border border-gray-200 dark:border-[#334155] rounded-lg shadow-lg px-3 py-2 text-xs pointer-events-none z-10" style={{ left: tooltip.x + 10, top: tooltip.y - 10 }}>
          <p className="font-semibold text-gray-900 dark:text-[#F1F5F9]">{tooltip.data.label || tooltip.data.id}</p>
          <p className="text-gray-500">Type: {tooltip.data.type}</p>
          {tooltip.data.risk != null && <p className="text-gray-500">Risk: {tooltip.data.risk}/100</p>}
        </div>
      )}
    </div>
  );
}
