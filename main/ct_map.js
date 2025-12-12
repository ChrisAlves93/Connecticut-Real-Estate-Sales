function impact_map(salesData, muniGeo, svgId) {
    let svg = d3.select("#" + svgId);
    if (svg.empty()) {
        svg = d3.create("svg")
            .attr("id", svgId)
            .attr("viewBox", "0 0 1200 800");
        d3.select("body").append(() => svg.node());
    }

    svg.selectAll("*").remove();

    let vb = svg.attr("viewBox");
    let width = 1200, height = 800;
    if (vb) {
        const parts = vb.split(/\s+/);
        if (parts.length === 4) {
            width = +parts[2];
            height = +parts[3];
        }
    }

    const margin = { top: 40, right: 40, bottom: 40, left: 40 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const g = svg.append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    g.append("rect")
        .attr("width", innerWidth)
        .attr("height", innerHeight)
        .attr("fill", "#f5f5f5");

    let featureCollection;
    if (muniGeo && muniGeo.type === "FeatureCollection") {
        featureCollection = muniGeo;
    } else {
        console.error("impact_map: muniGeo is not a FeatureCollection", muniGeo);
        featureCollection = { type: "FeatureCollection", features: [] };
    }

    const features = featureCollection.features || [];
    console.log("impact_map: number of CT town features", features.length);

    const projection = d3.geoMercator()
        .fitSize([innerWidth, innerHeight], featureCollection);

    const path = d3.geoPath().projection(projection);

    g.append("g")
        .attr("class", "ct-outline")
        .selectAll("path")
        .data(features)
        .join("path")
        .attr("class", "town")
        .attr("d", path)
        .attr("fill", "none")
        .attr("stroke", "#222")
        .attr("stroke-width", 1.5);

    let points = salesData.filter(d => d.hasCoords && isFinite(d.lon) && isFinite(d.lat));

    const maxPoints = 10000;
    if (points.length > maxPoints) {
        const step = Math.ceil(points.length / maxPoints);
        points = points.filter((d, i) => i % step === 0);
    }

    const pointGroup = g.append("g").attr("class", "sale-points");

    pointGroup.selectAll("circle.sale-point")
        .data(points)
        .join("circle")
        .attr("class", "sale-point")
        .attr("cx", d => projection([d.lon, d.lat])[0])
        .attr("cy", d => projection([d.lon, d.lat])[1])
        .attr("r", 2.2)
        .attr("fill", "#d73027")
        .attr("fill-opacity", 0.8)
        .on("mouseenter", (event, d) => {
            if (typeof highlightTownKey === "function" && d.townKey) {
                highlightTownKey(d.townKey);
            }
        })
        .on("mouseleave", (event, d) => {
            if (typeof clearHighlightTown === "function") {
                clearHighlightTown();
            }
        })
        .append("title")
        .text(d => {
            const town = d.town || "Unknown town";
            const addr = d.address || "";
            const saleVal = isFinite(d.sale) ? Math.round(d.sale).toLocaleString() : "N/A";
            return town + "\n" + addr + "\nSale: $" + saleVal;
        });

    svg.call(
        d3.zoom()
            .extent([[0, 0], [width, height]])
            .scaleExtent([1, 8])
            .on("zoom", event => {
                g.attr("transform", event.transform);
            })
    );

    svg.append("text")
        .attr("class", "chart-title")
        .attr("x", width / 2)
        .attr("y", 20)
        .attr("text-anchor", "middle")
        .style("font-size", "18px")
        .text("Connecticut Real Estate Sale Locations");
}