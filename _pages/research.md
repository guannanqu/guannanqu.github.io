---
layout: archive
title: "Research"
permalink: /research/
author_profile: true
---

<style>
  .research-heading {
    margin: 1.7em 0 0;
    padding-bottom: 0.35em;
    font-weight: 700;
    border-bottom: 1px solid rgba(0, 0, 0, 0.12);
  }
  .research-details {
    margin: 0.4em 0 1.4em;
  }
  .research-details > summary {
    list-style: none;
    cursor: pointer;
    display: inline-flex;
    align-items: center;
    gap: 0.45em;
    padding: 0.45em 0;
    color: #8b1a1a;
    font-weight: 700;
    -webkit-user-select: none;
            user-select: none;
  }
  .research-details > summary::-webkit-details-marker {
    display: none;
  }
  .research-details > summary::before {
    content: "\25B8"; /* ▸ */
    display: inline-block;
    -webkit-transition: -webkit-transform 0.2s ease;
            transition: transform 0.2s ease;
  }
  .research-details[open] > summary::before {
    -webkit-transform: rotate(90deg);
            transform: rotate(90deg);
  }
  .research-details > summary:hover {
    text-decoration: underline;
  }
  .research-details[open] > summary {
    margin-bottom: 0.2em;
  }
  /* Paper lists: keep bullets inside the text margin */
  .research-heading ~ ul,
  .research-details ul {
    margin: 0.4em 0 1.2em;
    padding-left: 1.3em;
  }
  .research-heading ~ ul li,
  .research-details ul li {
    margin-bottom: 0.45em;
    line-height: 1.5;
  }
  .research-heading ~ p {
    margin-bottom: 0.7em;
  }
  /* Dark mode: gold accent to match the site theme */
  html[data-theme="dark"] .research-heading {
    border-bottom-color: rgba(216, 181, 104, 0.25);
  }
  html[data-theme="dark"] .research-details > summary {
    color: #d8b568;
  }
</style>

My group studies how to make AI systems reliable, safe, and well understood. We work on three connected directions, bringing ideas from control, optimization, and reinforcement learning to modern AI. For a full list of papers, see [Publications](/publications/).

{% include research-diagram.html %}

## Reliable and Controllable Agentic AI
{: #agentic-ai .research-heading}

AI agents act over long horizons, in uncertain environments, and alongside other agents. We aim to make them reliable, safe, and controllable. Drawing on our background in control and reinforcement learning, we ask: Does an agent perform with low regret? Does it satisfy safety constraints? Does it stay on its goal under disturbances, including adversarial ones? Can it be steered and corrected when something goes wrong? How do many agents work together reliably when each one sees only part of the picture?

**Foundations: multi-agent systems**

- Alex DeWeese, Jiaoyang Li, Guannan Qu, [A Theoretical Framework for Parallel Lifelong MAPF Using Group Decentralized Planning](https://arxiv.org/abs/2608.17928), arXiv preprint arXiv:2608.17928, 2026.
- Ziyi Zhang, Xiyu Deng, Guannan Qu, Yorie Nakahira, [UAVGENT: A Language-Guided Distributed Control Framework](https://arxiv.org/abs/2602.13212), arXiv preprint arXiv:2602.13212, 2026.
- Vidur Sinha, Muhammed Ustaomeroglu, Guannan Qu, [Transformer-Based Multi-Agent Reinforcement Learning for Networked Systems with Long-Range Interactions](https://arxiv.org/abs/2511.13103), ECC 2026 (**Best Student Paper Award**).
- Emile Anand, Ishani Karmarkar, Guannan Qu, [Mean-field Sampling for Cooperative Multi-Agent Reinforcement Learning](https://openreview.net/pdf?id=CTsdZ3j6dR), NeurIPS 2025 (**Spotlight**).
- Alex DeWeese, Guannan Qu, [Thinking Beyond Visibility: A Near-Optimal Policy Framework for Locally Interdependent Multi-Agent MDPs](https://arxiv.org/abs/2506.04215), arXiv preprint arXiv:2506.04215, 2025.
- Alex DeWeese, Guannan Qu, [Locally Interdependent Multi-Agent MDP: Theoretical Framework for Decentralized Agents with Dynamic Dependencies](https://arxiv.org/abs/2406.06823), ICML 2024.

**Foundations: regret, stability, and robustness**

- Ziyi Zhang, Yorie Nakahira, Guannan Qu, [Stabilizing LTI Systems under Partial Observability: Sample Complexity and Fundamental Limits](https://openreview.net/pdf?id=KwHsZJatB8), NeurIPS 2025.
- Ziyi Zhang, Yorie Nakahira, Guannan Qu, [Predictive Control and Regret Analysis of Non-Stationary MDP with Look-ahead Information](https://arxiv.org/abs/2409.08434), TMLR 2025.
- Yiheng Lin, Yang Hu, Guannan Qu, Tongxin Li, Adam Wierman, [Bounded-regret MPC via perturbation analysis: prediction error, constraints, and nonlinearity](https://arxiv.org/abs/2210.12312), NeurIPS 2022.
- Tongxin Li, Ruixiao Yang, Guannan Qu, Guanya Shi, Chenkai Yu, Adam Wierman, Steven Low, [Robustness and Consistency in Linear Quadratic Control with Predictions](https://arxiv.org/pdf/2106.09659.pdf), ACM SIGMETRICS 2022.

## AI Safety and Interpretability
{: #ai-safety .research-heading}

We study both how unsafe behaviors arise during training and how to detect them in trained models. We read a model's internal activations to monitor behaviors such as reward hacking and alignment faking. We also study how training forms these behaviors, when it generalizes in unintended ways, and how to design training methods that prevent this.

**Understanding and monitoring trained models**

- Muhammed Ustaomeroglu, Guannan Qu, [Proactive Monitoring and Mitigation of Reward Hacking in Recursively Improving AI via Representational Effective Theory](https://arxiv.org/abs/2611.37159), arXiv preprint arXiv:2611.37159, 2026. ([project website](https://ustaomeroglu.github.io/RET/reward-hacking.html))
- Muhammed Ustaomeroglu, Guannan Qu, [Understanding, Predicting, and Steering LLM Behavior via Representational Effective Theory](https://arxiv.org/abs/2605.09294), arXiv preprint arXiv:2605.09294, 2026. ([project website](https://ustaomeroglu.github.io/RET/))
- Muhammed Ustaomeroglu, Baris Askin, Gauri Joshi, Carlee Joe-Wong, Guannan Qu, [Internal Planning in Language Models: Characterizing Horizon and Branch Awareness](https://openreview.net/pdf?id=dqGWQdFdTC), ICLR 2026.

**How training creates or prevents unsafe behavior**

- Baris Askin, Muhammed Ustaomeroglu, Anupam Nayak, Gauri Joshi, Guannan Qu, Carlee Joe-Wong, [Emergent Misalignment as Data-Mediated Transfer](https://arxiv.org/abs/2605.12798), NeurIPS 2026.
- Muhammed Ustaomeroglu, Guannan Qu, [BLOCK-EM: Preventing Emergent Misalignment via Latent Blocking](https://arxiv.org/abs/2602.00767), ICML 2026.
- Muhammed Ustaomeroglu, Ziyue Xu, Hanshen Xiao, Peter Cnudde, Guannan Qu, Holger R. Roth, [TRAP: Understanding and Mitigating Privacy Memorization in Language Models](https://arxiv.org/abs/2609.32293), arXiv preprint arXiv:2609.32293, 2026.

## Optimization and Learning Dynamics
{: #learning-dynamics .research-heading}

We study how gradient-based training turns data into features, starting from individual neurons. We ask why neurons specialize or become redundant, how the optimizer shapes what is learned, and how to design better optimizers. These questions also underpin our safety work, where we study how training creates or prevents specific behaviors in large language models.

- [Gradient Mechanics](/gradient-mechanics/gate-attractors/): how gradient descent drives the formation and representation of neurons, with live training demos in the browser (project website).
- Euijin Hong, Guannan Qu, [Activation-Keyed Momentum: An Anisotropic Momentum Update via the Delta Rule](https://arxiv.org/abs/2608.19491), NeurIPS 2026. ([project website](https://euijinh.github.io/posts/2026/ak-momentum/))
- Alex DeWeese, Guannan Qu, [Revisiting Policy Gradients for Restricted Policy Classes: Escaping Myopic Local Optima with k-Step Policy Gradients](https://arxiv.org/abs/2605.10909), arXiv preprint arXiv:2605.10909, 2026.
- Muhammed Ustaomeroglu, Guannan Qu, [A Theoretical Study of (Hyper) Self-Attention through the Lens of Interactions: Representation, Training, Generalization](https://arxiv.org/abs/2506.06179), ICML 2025.

## Archived Research
{: #archived-research .research-heading}

These are earlier lines of work in control, reinforcement learning, optimization, and power systems. Many of the ideas carry over to our current directions.

### Sampling-based Control
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

Sampling-based control like MPPI has been widely used in robotics, especially in contact-rich non-smooth optimal control problems (e.g. locomotion for legged robots). However, from an optimization standpoint, why they can converge in highly **NON-CONVEX** problems and how to design the best sampling strategy are poorly understood. In this line of work, we develop fundamental theoretical understandings of sampling-based control algorithms, based on which we propose novel new design principles, unlocking new capabilities in robotics.

The theory underpinning comes from this paper which reveals a coverage and optimality tradeoff in selecting the sampling variance, which explains the convergence property of sampling-based control:

- Zeji Yi, Chaoyi Pan, Guanya Shi, Guannan Qu, Global Convergence of Sampling-Based Nonconvex Optimization through Diffusion-Style Smoothing, preprint 2026. [link](https://arxiv.org/abs/2605.16520)

The tradeoff has practical implications: leveraging the tradeoff, we develop new sampling-based methods with improved convergence properties, and demonstrate their superior performance in real-world robotic control problems. This includes an **ICRA 2025 best paper finalist**.

- Haoru Xue, Chaoyi Pan, Zeji Yi, Guannan Qu, Guanya Shi, [Full-order Sampling-Based MPC for Torque-Level Locomotion Control via Diffusion-Style Annealing](https://arxiv.org/abs/2409.15610), ICRA 2025 (Best Conference Paper Award Finalist).
- Chaoyi Pan, Zeji Yi, Guanya Shi, Guannan Qu, [Model-based Diffusion for Trajectory Optimization](https://doi.org/10.52202/079017-1846), NeurIPS 2024.
- Zeji Yi, Chaoyi Pan, Guanqi He, Guannan Qu, Guanya Shi, [CoVO-MPC: Theoretical Analysis of Sampling-based MPC and Optimal Covariance Design](https://arxiv.org/abs/2401.07369), L4DC 2024.
</details>

### Reinforcement Learning and Control for Networked Systems
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

Reinforcement Learning (RL) has achieved many sucess in single-agent systems, but its application to large scale networked systems face a major obstacle: scalability. Put more concretely, the scalibity issue lies in that the state or action space of such networked systems can be exponentially large in the number of nodes; further, each agent only has local observation of the state of the network. In this project, we investigate how we can use the network structure to make RL scalable for networked systems.

- Guannan Qu, Adam Wierman, Na Li, Scalable Reinforcement Learning for Multi-Agent Networked Systems, Operations Research 2021 ([link](https://arxiv.org/abs/1912.02906))
- Guannan Qu, Yiheng Lin, Adam Wierman, Na Li, Scalable Multi-Agent Reinforcement Learning for Networked Systems with Average Reward, NeurIPS 2020 ([link](https://proceedings.neurips.cc//paper/2020/file/168efc366c449fab9c2843e9b54e2a18-Paper.pdf))
- Yiheng Lin, Guannan Qu, Longbo Huang, Adam Wierman, Multi-Agent Reinforcement Learning in Stochastic Networked Systems, NeurIPS 2021. ([link](https://arxiv.org/abs/2006.06555))
- Yizhou Zhang\*, Guannan Qu\*, Pan Xu\*, Yiheng Lin, Zaiwei Chen, Adam Wierman, [Global Convergence of Localized Policy Iteration in Networked Multi-Agent Reinforcement Learning](https://arxiv.org/abs/2211.17116), ACM SIGMETRICS 2023. (\* equal contribution)

As an application, we have also applied RL to power systems.

- Scalable RL for microgrid inverter control ([link](https://arxiv.org/pdf/2312.04371.pdf)), where we demonstrated the superior scalability of the proposed scalable RL framework.
- Review paper on RL for power systems ([link](https://arxiv.org/abs/2102.01168))
- Stable RL for voltage control ([link](https://arxiv.org/abs/2109.14854))

Even without learning, the control of a networked systems is already a challenging problem. To that end, I have developed fundamental theories regarding how to design distributed algorithms for control and optimization of networked systems using only local information and local communication.

- Eric Xu, Guannan Qu, [Stability and Regret bounds on Distributed Truncated Predictive Control for Networked Dynamical Systems](https://arxiv.org/pdf/2310.06194.pdf), arXiv preprint arXiv:2310.06194.
- Eric Xu and Guannan Qu, Natural Policy Gradient Preserves Spatial Decay Properties for Control of Networked Dynamical Systems, IEEE Conference on Decision and Control, 2023.
- Sungho Shin, Yiheng Lin, Guannan Qu, Adam Wierman, Mihai Anitescu, [Near-Optimal Distributed Linear-Quadratic Regulator for Networked Systems](https://arxiv.org/pdf/2204.05551.pdf), accepted to SIAM Journal on Control and Optimization.
- Yiheng Lin, Judy Gan, Guannan Qu, Yash Kanoria, Adam Wierman, [Decentralized Online Convex Optimization in Networked Systems](https://proceedings.mlr.press/v162/lin22c/lin22c.pdf), ICML 2022.
- Guannan Qu and Na Li, [Accelerated Distributed Nesterov Gradient Descent](https://arxiv.org/abs/1705.07176), *IEEE Transactions on Automatic Control*, vol. 65, no. 6, pp. 2566 - 2581, June 2020.
- Guannan Qu and Na Li, [Harnessing Smoothness to Accelerate Distributed Optimization](https://arxiv.org/abs/1605.07112), *IEEE Transactions on Control of Network Systems*, vol. 5, no. 3, pp. 1245-1260, Sept. 2018.
</details>

### Model Predictive Control
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

Model Prediction Control (MPC) is one of the most popular and flexible controller design approaches, yet its performance guarantee has long been not well understood, particularly when it comes to time-varying systems and systems with constraints. In this project, we propose a general perturbation analsyis framework that bounds the regret of MPC.

- Yiheng Lin, Yang Hu, Guanya Shi, Haoyuan Sun, Guannan Qu, Adam Wierman,
Perturbation-based regret analysis of predictive control in linear time varying systems, NeurIPS 2021 ([link](https://arxiv.org/pdf/2106.10497.pdf))
- Yiheng Lin, Yang Hu, Guannan Qu, Tongxin Li, Adam Wierman, Bounded-regret MPC via perturbation analysis: prediction error, constraints, and nonlinearity, NeurIPS 2022.
</details>

### Learn to Stabilize
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

Machine learning has been applied to control systems to learn to control an unknown system with provable performance guarantee (e.g. regret, competitive ratio). However, in addition to performance, an equally important property of control systems is *stability*, without which there is no performance to even talk about. In this project, we investigate the ``learn to stabilize'' problem for an unknown system, and study fundamental questions like sample complexity.

- Ziyi Zhang, Yorie Nakahira, Guannan Qu, Stabilizing Linear Systems under Partial Observability: Sample Complexity and Fundamental Limits, NeurIPS 2025 ([link](https://openreview.net/pdf?id=KwHsZJatB8))
- Ziyi Zhang, Yorie Nakahira, Guannan Qu, Learning to stabilize unknown LTI systems on a single trajectory under stochastic noise, UAI 2025.
- Yang Hu, Adam Wierman, Guannan Qu, On the Sample complexity of stabilizing LTI systems on a Singlle Trajectory, NeurIPS 2022 ([link](https://arxiv.org/abs/2202.07187))
- Songyuan Zhang, Yumeng Xiu, Guannan Qu, Chuchu Fan, [Compositional Neural Certificates for Networked Dynamical Systems](https://proceedings.mlr.press/v211/zhang23a.html), 5th Learning for Dynamics and Control Conference, 2023 (oral presentation).
</details>

### Bridging Model-based and Model-Free Methods
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

Traditional controller synthesis typicalls starts with a first-princeples model and designs a controller with provable stability and robustness guarantee. In contrast, recent RL approaches do not assume a model and learns a controller (often times neural network based) in a data driven manner, which experimentally can perform well even for complex dynamical systems. However, the RL approach is often data and computation heavy, requires extensive tuning, and lacks provable guarantess. In this project, we seek to combine both approaches and achieve the best of both worlds.

- Junxuan Shen, Adam Wierman, Guannan Qu, Combining Model-based Controller and ML Advice via Convex Reparameterization, L4DC 2024 ([link](https://proceedings.mlr.press/v242/shen24a.html))
- Guannan Qu, Chenkai Yu, Steven Low, Adam Wierman, Exploiting Linear Models for Model-Free Nonlinear Control: A Provably Convergent Policy Gradient Approach ([link](https://arxiv.org/pdf/2006.07476))
- Tongxin Li, Ruixiao Yang, Guannan Qu, Guanya Shi, Chenkai Yu, Adam Wierman, Steven Low, Robustness and Consistency in Linear Quadratic Control with Predictions , ACM SIGMETRICS 2022 ([link](https://arxiv.org/pdf/2106.09659.pdf)).
- Tongxin Li, Ruixiao Yang, Guannan Qu, Yiheng Lin, Adam Wierman, Steven H Low, [Certifying Black-Box Policies With Stability for Nonlinear Control](https://ieeexplore.ieee.org/abstract/document/10034859/), *IEEE Open Journal of Control Systems*, vol. 2, 2023.
</details>

### Application: power systems
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

Many of our research is inspired by applications in power systems, particularly distributed control and coordination of distributed energy resources. Here is a list of relevant power system publications.

- Han Xu, Jialin Zheng, Guannan Qu, [A Scalable Network-Aware Multi-Agent Reinforcement Learning Framework for Decentralized Inverter-based Voltage Control](https://arxiv.org/pdf/2312.04371.pdf), arXiv preprint arXiv:2312.04371 (2023).
- Xin Chen, Guannan Qu, Yujie Tang, Steven Low, Na Li, Reinforcement Learning for Selective Key Applications in Power Systems: Recent Advances and Future Challenges, accepted to IEEE Transactions on Smart Grid. ([link](https://arxiv.org/abs/2102.01168))
- Yuanyuan Shi*, Guannan Qu*, Steven Low, Anima Anandkumar, Adam Wierman, Stability Constrained Reinforcement Learning for Real-Time Voltage Control , American Control Conference 2022. (* denotes equal contribution) ([link](https://arxiv.org/abs/2109.14854))
- Guannan Qu and Na Li, Optimal Distributed Feedback Voltage Control under Limited Reactive Power, IEEE Transactions on Power Systems, vol. 35, no. 1, pp. 315 - 331, January 2020.
- Sindri Magnússon, Guannan Qu and Na Li, Distributed Optimal Voltage Control with Asynchronous and Delayed Communication, IEEE Transactions on Smart Grid, vol. 11, no. 4, pp. 3469 - 3482, July 2020.
- Sindri Magnússon, Guannan Qu, Carlo Fischione, Na Li, Voltage Control Using Limited Communication, IEEE Transactions on Control of Network Systems, vol. 6, no. 3, pp 993-1003, Sept. 2019.
- Niloy Patari, Anurag K Srivastava, Guannan Qu, Na Li, Distributed Voltage Control for Three-Phase Unbalanced Distribution Systems with DERs and Practical Constraints, accepted to IEEE Transactions on Industry Applications.
- Xiaoqi Tan, Guannan Qu, Bo Sun, Na Li, and Danny H.K. Tsang, Optimal Scheduling of Battery Charging Station Serving Electric Vehicles Based on Battery Swapping, IEEE Transactions on Smart Grid, vol. 10, no. 2, pp. 1372-1384, March 2019.
</details>

### Optimization Theory
{: .research-heading}

<details class="research-details" markdown="1">
<summary>Click to see details and papers in this topic</summary>

- Distributed optimization, particularly the analysis of the gradient tracking idea ([link](https://arxiv.org/pdf/1605.07112.pdf)) and its accelerated version ([link](https://arxiv.org/pdf/1705.07176.pdf))
- Exponential stability (aka linear convergence) of the primal-dual gradient algorithm ([paper1](https://arxiv.org/pdf/1803.01825.pdf), [paper 2](https://arxiv.org/pdf/1903.09580.pdf))
</details>
